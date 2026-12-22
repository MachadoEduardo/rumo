"use client";

import { useResumes } from "@/features/resumes/hooks/use-resumes";
import { confirmedResumes } from "@/features/resumes/resume-choice";
import { LoadError } from "@/shared/components/load-error";
import { isSessionExpired } from "@/shared/lib/api-client";

import { AtsChoicePage } from "./ats-choice-page";

export function AtsChoiceScreen() {
  const query = useResumes();
  const resumes = query.data;

  if (query.isError && !resumes && !isSessionExpired(query.error)) {
    return (
      <LoadError
        title="Não foi possível carregar seus currículos"
        onRetry={() => void query.refetch()}
        isRetrying={query.isRefetching}
      />
    );
  }

  // The list kept from before may not know about a resume that was just confirmed.
  const isOutdated =
    resumes && confirmedResumes(resumes).length === 0 && !query.isFetchedAfterMount;

  return <AtsChoicePage resumes={isOutdated ? undefined : resumes} />;
}
