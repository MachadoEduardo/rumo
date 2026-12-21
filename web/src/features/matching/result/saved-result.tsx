"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { toastExecutionError } from "@/shared/executions/toast-execution-error";

import type { MatchDetail } from "../api";
import { useAnswerGap, useCorrectRequirement, useStartMatch } from "../hooks/use-match";
import { ResultPage } from "./result-page";

type SavedResultProps = { match: MatchDetail; focusTitle: boolean };

export function SavedResult({ match, focusTitle }: SavedResultProps) {
  const router = useRouter();
  const startMatch = useStartMatch();
  const answering = useAnswerGap(match.id);
  const correcting = useCorrectRequirement(match);
  const analyzingAgain = useMutation({
    mutationFn: () => startMatch({ resume_id: match.resume_id, job_id: match.job_id }),
    onSuccess: ({ id }) => router.push(`/analises/${id}`),
    onError: (error) => toastExecutionError(error, router.push),
  });

  return (
    <ResultPage
      result={match}
      onAnswer={(item, answer) => answering.mutateAsync({ item, answer })}
      onCorrect={(item, correction) => correcting.mutateAsync({ item, correction })}
      onAnalyzeAgain={() => analyzingAgain.mutate()}
      isAnalyzingAgain={analyzingAgain.isPending || analyzingAgain.isSuccess}
      focusTitle={focusTitle}
      back={{ href: "/painel", label: "Painel" }}
      hrefs={{
        resume: `/curriculos/${match.resume_id}`,
        newMatch: "/analises/nova",
        latest: `/analises/${match.newer_match_id}`,
      }}
    />
  );
}
