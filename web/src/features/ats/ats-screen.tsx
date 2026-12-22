"use client";

import type { ReactNode } from "react";

import { useResume } from "@/features/resumes/hooks/use-resumes";
import { withReturnPath } from "@/features/resumes/return-path";
import { keptReviewOf } from "@/features/resumes/review/kept-reviews";
import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { LoadError } from "@/shared/components/load-error";
import { isApiError, isMissing, isSessionExpired } from "@/shared/lib/api-client";

import { ATS_PATH } from "./api";
import { AtsPage, AtsPageSkeleton } from "./ats-page";
import { useAtsResume } from "./hooks/use-ats-resume";
import { useFormattingIssues } from "./hooks/use-formatting-issues";

type AtsScreenProps = { resumeId: string; analyzeJobButton: ReactNode };

export function AtsScreen({ resumeId, analyzeJobButton }: AtsScreenProps) {
  const query = useAtsResume(resumeId);
  // Only for the title, so its failure does not hide the preview.
  const resumeQuery = useResume(resumeId);
  // Without an answer only the notice is missing, so its loading and its failure are not shown.
  const { data: formattingIssues = [] } = useFormattingIssues(resumeId);
  const resumeHref = withReturnPath(`/curriculos/${resumeId}`, ATS_PATH);

  if (isMissing(query.error)) {
    return (
      <GuidedEmptyState
        dumoState="error"
        title="Não encontramos esse currículo"
        description="Ele pode ter sido excluído, ou o endereço está incompleto."
        action={{ label: "Ver meus currículos", href: "/curriculos" }}
      />
    );
  }
  if (isApiError(query.error, "resume_not_confirmed")) {
    return (
      <GuidedEmptyState
        title="Este currículo ainda não foi confirmado"
        description={query.error.message}
        action={{ label: "Abrir o currículo", href: resumeHref }}
      />
    );
  }
  if (!query.data) {
    if (query.isPending || isSessionExpired(query.error)) return <AtsPageSkeleton />;
    return (
      <LoadError
        title="Não foi possível carregar a prévia"
        onRetry={() => void query.refetch()}
        isRetrying={query.isRefetching}
      />
    );
  }
  if (resumeQuery.isPending) return <AtsPageSkeleton />;

  return (
    <AtsPage
      resumeId={resumeId}
      resume={query.data}
      resumeTitle={resumeQuery.data?.title}
      editHref={resumeHref}
      hasUnsavedEdits={keptReviewOf(resumeId) !== undefined}
      formattingIssues={formattingIssues}
      analyzeJobButton={analyzeJobButton}
    />
  );
}
