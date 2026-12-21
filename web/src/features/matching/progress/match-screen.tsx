"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { LoadError } from "@/shared/components/load-error";
import { activeExecutionHref } from "@/shared/executions/active-execution";
import { type Execution, isExecutionActive } from "@/shared/executions/api";
import { useExecutionStream } from "@/shared/executions/hooks/use-execution-stream";
import { ApiError, isApiError, isSessionExpired } from "@/shared/lib/api-client";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { deleteJob, fetchMatch, type MatchDetail, matchQueryKey, retryMatch } from "../api";
import { dropJobDraft, keepJobDraft } from "../new-match/job-draft";
import { MatchProgressPage } from "./match-progress-page";

export function MatchSkeleton() {
  return (
    <div role="status" aria-label="Carregando a análise" className="mx-auto max-w-2xl">
      <Skeleton className="h-10 w-3/4" />
      <Skeleton className="mt-3 h-6 w-48" />
      <Skeleton className="mt-6 h-96 w-full rounded-2xl" />
    </div>
  );
}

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
};

function FollowedMatch({ match, execution, onRetry, isRetrying, hasRetried }: FollowedMatchProps) {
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
      onFixText={() => user && fixingText.mutate(user.id)}
      isFixingText={fixingText.isPending || fixingText.isSuccess}
      fixTextError={fixingText.isError ? "Não deu para apagar a vaga. Tente de novo." : null}
      back={{ href: "/painel", label: "Painel" }}
      focusTitle={hasRetried}
    />
  );
}

/** The queue refused the last try, so there is no execution to follow. */
function MatchNotStarted({ onRetry, isRetrying }: { onRetry: () => void; isRetrying: boolean }) {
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

/** 422 is an address whose id is not even valid. */
function isMissing(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.status === 422);
}

export function MatchScreen({ matchId }: { matchId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: matchQueryKey(matchId),
    queryFn: () => fetchMatch(matchId),
  });
  const retrying = useMutation({
    mutationFn: () => retryMatch(matchId),
    onSuccess: (match) => queryClient.setQueryData(matchQueryKey(matchId), match),
    onError: (error) => {
      const href = activeExecutionHref(error);
      toast.error(error.message, {
        action: href ? { label: "Acompanhar", onClick: () => router.push(href) } : undefined,
      });
    },
  });
  const match = query.data;

  if (isMissing(query.error)) {
    return (
      <GuidedEmptyState
        dumoState="error"
        title="Não encontramos essa análise"
        description="Ela pode ter sido excluída, ou o endereço está incompleto."
        action={{ label: "Nova análise", href: "/analises/nova" }}
      />
    );
  }
  if (!match) {
    if (query.isPending || isSessionExpired(query.error)) return <MatchSkeleton />;
    return (
      <LoadError
        title="Não foi possível carregar a análise"
        onRetry={() => void query.refetch()}
        isRetrying={query.isRefetching}
      />
    );
  }

  const retry = () => retrying.mutate();
  if (!match.execution) {
    return <MatchNotStarted onRetry={retry} isRetrying={retrying.isPending} />;
  }
  return (
    <FollowedMatch
      key={match.execution.id}
      match={match}
      execution={match.execution}
      onRetry={retry}
      isRetrying={retrying.isPending}
      hasRetried={retrying.isSuccess}
    />
  );
}
