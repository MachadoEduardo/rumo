import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { isApiError } from "@/shared/lib/api-client";

import {
  type Execution,
  executionEventsUrl,
  executionQueryKey,
  fetchExecution,
  isExecutionActive,
} from "../api";

/**
 * connecting: waiting for the first event. live: events are arriving. reconnecting: the
 * connection dropped and is being opened again. lost: reopening failed too many times.
 * finished: the execution ended and the stream was closed on purpose.
 */
export type StreamConnection = "connecting" | "live" | "reconnecting" | "lost" | "finished";

const REOPEN_DELAY_MS = 3000;
const MAX_REOPENS = 5;

/** Remount (key={executionId}) to follow a different execution. */
export function useExecutionStream(executionId: string) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: executionQueryKey(executionId),
    queryFn: () => fetchExecution(executionId),
    // The stream keeps this entry current; refetching on focus would only repeat it.
    staleTime: Infinity,
  });
  const [connection, setConnection] = useState<StreamConnection>("connecting");
  const [connectionRound, setConnectionRound] = useState(0);

  useEffect(() => {
    let source: EventSource | null = null;
    let reopenTimer: number | undefined;
    let reopens = 0;
    let disposed = false;

    function reopenLater() {
      if (reopens >= MAX_REOPENS) {
        setConnection("lost");
        return;
      }
      reopens += 1;
      setConnection("reconnecting");
      reopenTimer = window.setTimeout(open, REOPEN_DELAY_MS);
    }

    async function findOutWhyItClosed() {
      try {
        const execution = await queryClient.fetchQuery({
          queryKey: executionQueryKey(executionId),
          queryFn: () => fetchExecution(executionId),
          staleTime: 0,
        });
        if (disposed) return;
        if (isExecutionActive(execution)) reopenLater();
        else setConnection("finished");
      } catch (error) {
        // An expired session is handled globally (back to sign in); a missing execution
        // shows its own message. Anything else, such as the API restarting, is worth retrying.
        if (disposed || isApiError(error, "execution_not_found")) return;
        reopenLater();
      }
    }

    function open() {
      const current = new EventSource(executionEventsUrl(executionId));
      source = current;

      current.addEventListener("snapshot", (event) => {
        const execution = JSON.parse(event.data) as Execution;
        queryClient.setQueryData(executionQueryKey(executionId), execution);
        reopens = 0;
        if (isExecutionActive(execution)) {
          setConnection("live");
        } else {
          // Closing first: when the server ends the stream, EventSource would reconnect.
          current.close();
          setConnection("finished");
        }
      });

      current.onerror = () => {
        if (current.readyState === EventSource.CONNECTING) {
          // The browser retries a dropped stream on its own.
          setConnection("reconnecting");
          return;
        }
        // The browser gave up because an answer was not a stream (API restarting, session
        // expired, execution gone).
        setConnection("reconnecting");
        void findOutWhyItClosed();
      };
    }

    open();
    return () => {
      disposed = true;
      window.clearTimeout(reopenTimer);
      source?.close();
    };
  }, [executionId, connectionRound, queryClient]);

  function reconnect() {
    setConnection("connecting");
    setConnectionRound((round) => round + 1);
  }

  return { query, connection, reconnect };
}
