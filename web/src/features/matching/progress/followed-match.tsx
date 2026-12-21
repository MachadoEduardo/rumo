"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RotateCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { type Execution, isExecutionActive } from "@/shared/executions/api";
import { useExecutionStream } from "@/shared/executions/hooks/use-execution-stream";
import { isApiError } from "@/shared/lib/api-client";
import { Button } from "@/shared/ui/button";

import { deleteJob, type MatchDetail, matchQueryKey } from "../api";
import { dropJobDraft, keepJobDraft } from "../new-match/job-draft";
import { MatchProgressPage } from "./match-progress-page";

function useFixText(match: MatchDetail) {
  const router = useRouter();

  return useMutation({
    mutationFn: async (ownerId: string) => {
      // Kept before deleting, so no path loses what was pasted.
      keepJobDraft({
        ownerId,
        description: match.job_description,
        resumeId: match.resume_id,
      });
      await deleteJob(match.job_id).catch((error: unknown) => {
        if (!isApiError(error, "job_not_found")) throw error;
      });
    },
    onSuccess: () => router.replace("/analises/nova"),
    onError: dropJobDraft,
  });
}

type FollowedMatchProps = {
  match: MatchDetail;
  execution: Execution;
  onRetry: () => void;
  isRetrying: boolean;
  hasRetried: boolean;
  onSeeResult: () => void;
};

export function FollowedMatch({
  match,
  execution,
  onRetry,
  isRetrying,
  hasRetried,
  onSeeResult,
}: FollowedMatchProps) {
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const { query, connection, reconnect } = useExecutionStream(execution.id);
  const fixingText = useFixText(match);
  const current = query.data ?? execution;
  const isJobJustRead =
    current.steps.at(0)?.status === "succeeded" && match.requirement_count === 0;
  const justFinished = match.status === "analyzing" && !isExecutionActive(current);

  useEffect(() => {
    if (isJobJustRead || justFinished) {
      void queryClient.invalidateQueries({ queryKey: matchQueryKey(match.id) });
    }
  }, [isJobJustRead, justFinished, match.id, queryClient]);

  return (
    <MatchProgressPage
      resumeTitle={match.resume_title}
      found={
        match.requirement_count > 0
          ? { ...match.job, requirementCount: match.requirement_count }
          : null
      }
      execution={current}
      connection={connection}
      onReconnect={reconnect}
      onRetry={onRetry}
      isRetrying={isRetrying}
      onSeeResult={onSeeResult}
      onFixText={() => user && fixingText.mutate(user.id)}
      isFixingText={fixingText.isPending || fixingText.isSuccess}
      fixTextError={fixingText.isError ? "Não deu para apagar a vaga. Tente de novo." : null}
      back={{ href: "/painel", label: "Painel" }}
      focusTitle={hasRetried}
    />
  );
}

/** The queue refused the last try, so there is no execution to follow. */
export function MatchNotStarted({
  onRetry,
  isRetrying,
}: {
  onRetry: () => void;
  isRetrying: boolean;
}) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-2xl rounded-2xl border border-border bg-card p-5 md:p-6"
    >
      <h1 className="text-xl leading-7 font-bold">A análise não começou</h1>
      <p className="mt-1 leading-6 text-muted-foreground">
        O texto da vaga está guardado. Tente de novo.
      </p>
      <Button
        onClick={isRetrying ? undefined : onRetry}
        aria-disabled={isRetrying}
        className="mt-4 w-full sm:w-auto"
      >
        <RotateCw aria-hidden="true" className={isRetrying ? "animate-spin" : undefined} />
        Tentar de novo
      </Button>
    </div>
  );
}
