"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { LoadError } from "@/shared/components/load-error";
import { toastExecutionError } from "@/shared/executions/toast-execution-error";
import { isMissing, isSessionExpired } from "@/shared/lib/api-client";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { DEFAULT_SIGNED_IN_PATH } from "@/shared/lib/safe-next-path";

import { useMatch, useRetryMatch } from "./hooks/use-match";
import { FollowedMatch, MatchNotStarted } from "./progress/followed-match";
import { ResultSkeleton } from "./result/components/result-skeleton";
import { SavedResult } from "./result/saved-result";

export function MatchScreen({ matchId }: { matchId: string }) {
  const router = useRouter();
  const query = useMatch(matchId);
  const retrying = useRetryMatch(matchId);
  const [hasFollowed, setHasFollowed] = useState(false);
  const [wantsResult, setWantsResult] = useState(false);
  const match = query.data;

  // Whoever watched the analysis stays on it until asking for the result.
  // A copy kept from an earlier visit may be out of date, so it does not count.
  if (match?.status === "analyzing" && !query.isFetching && !hasFollowed) setHasFollowed(true);

  if (isMissing(query.error)) {
    return (
      <GuidedEmptyState
        dumoState="error"
        title="Não encontramos essa análise"
        description="Ela pode ter sido excluída, ou o endereço está incompleto."
        action={
          IS_DEMO_MODE
            ? { label: "Ir para o painel", href: DEFAULT_SIGNED_IN_PATH }
            : { label: "Nova análise", href: "/analises/nova" }
        }
      />
    );
  }
  if (!match) {
    if (query.isPending || isSessionExpired(query.error)) return <ResultSkeleton />;
    return (
      <LoadError
        title="Não foi possível carregar a análise"
        onRetry={() => void query.refetch()}
        isRetrying={query.isRefetching}
      />
    );
  }

  if (match.status === "done" && (!hasFollowed || wantsResult)) {
    return <SavedResult match={match} focusTitle={wantsResult} />;
  }

  async function seeResult() {
    setWantsResult(true);
    if (match?.status === "done") return;
    const { error } = await query.refetch();
    if (error) {
      setWantsResult(false);
      toast.error(error.message);
    }
  }

  const retry = () =>
    retrying.mutate(undefined, { onError: (error) => toastExecutionError(error, router.push) });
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
      onSeeResult={() => void seeResult()}
    />
  );
}
