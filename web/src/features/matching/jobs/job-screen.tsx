"use client";

import { useRouter } from "next/navigation";

import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { LoadError } from "@/shared/components/load-error";
import { isMissing, isSessionExpired } from "@/shared/lib/api-client";

import { useDeleteJob, useJobPage, useRenameJob } from "../hooks/use-jobs";
import { JobPage, JobPageSkeleton } from "./job-page";

export function JobScreen({ jobId }: { jobId: string }) {
  const router = useRouter();
  const query = useJobPage(jobId);
  const renaming = useRenameJob(jobId);
  const deleting = useDeleteJob(jobId);
  const job = query.data;

  if (isMissing(query.error)) {
    return (
      <GuidedEmptyState
        dumoState="error"
        title="Não encontramos essa vaga"
        description="Ela pode ter sido excluída, ou o endereço está incompleto."
        action={{ label: "Ver vagas", href: "/vagas" }}
      />
    );
  }
  if (!job) {
    if (query.isPending || isSessionExpired(query.error)) return <JobPageSkeleton />;
    return (
      <LoadError
        title="Não foi possível carregar a vaga"
        onRetry={() => void query.refetch()}
        isRetrying={query.isRefetching}
      />
    );
  }

  return (
    <JobPage
      job={job}
      onRename={async (names) => {
        await renaming.mutateAsync(names);
      }}
      onDelete={() => deleting.mutateAsync()}
      onDeleted={() => router.replace("/vagas")}
      hrefs={{
        jobs: "/vagas",
        newMatch: `/analises/nova?vaga=${jobId}`,
        match: (id) => `/analises/${id}`,
      }}
    />
  );
}
