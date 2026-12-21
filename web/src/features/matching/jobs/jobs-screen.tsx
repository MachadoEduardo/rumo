"use client";

import { LoadError } from "@/shared/components/load-error";
import { isSessionExpired } from "@/shared/lib/api-client";

import { useJobs } from "../hooks/use-jobs";
import { JobsPage } from "./jobs-page";

const hrefs = { newMatch: "/analises/nova", job: (id: string) => `/vagas/${id}` };

export function JobsScreen() {
  const query = useJobs();

  if (query.isError && !query.data && !isSessionExpired(query.error)) {
    return (
      <LoadError
        title="Não foi possível carregar suas vagas"
        onRetry={() => void query.refetch()}
        isRetrying={query.isRefetching}
      />
    );
  }

  return <JobsPage jobs={query.data} hrefs={hrefs} />;
}
