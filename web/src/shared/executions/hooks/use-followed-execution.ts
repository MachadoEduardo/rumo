import { useQuery } from "@tanstack/react-query";

import { isMissing, isSessionExpired } from "@/shared/lib/api-client";

import { type Execution, executionQueryKey, fetchExecution, isExecutionActive } from "../api";

const FOLLOW_REFRESH_MS = 2000;

export function nextRefresh(execution: Execution, error: unknown): number | false {
  const isOver = !isExecutionActive(execution);
  return isOver || isMissing(error) || isSessionExpired(error) ? false : FOLLOW_REFRESH_MS;
}

/** The execution as it is now, asked again by itself until it ends. */
export function useFollowedExecution(execution: Execution) {
  const query = useQuery({
    queryKey: executionQueryKey(execution.id),
    queryFn: () => fetchExecution(execution.id),
    initialData: execution,
    refetchInterval: ({ state }) => nextRefresh(state.data ?? execution, state.error),
  });
  const isGone = isMissing(query.error);
  // The failure count goes back to zero on every new request; the error stays until one works.
  const isFailing = query.isError || query.failureCount > 0 || query.isPaused;

  return {
    execution: query.data,
    isReconnecting: isFailing && !isGone && isExecutionActive(query.data),
    /** Deleted in another tab, along with what it was working on. */
    isGone,
  };
}
