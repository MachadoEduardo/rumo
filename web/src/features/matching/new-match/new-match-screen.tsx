"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { resumesQueryKey } from "@/features/resumes/api";
import { useResumes } from "@/features/resumes/hooks/use-resumes";
import { BackLink } from "@/shared/components/back-link";
import { LoadError } from "@/shared/components/load-error";
import { isSessionExpired } from "@/shared/lib/api-client";
import { Skeleton } from "@/shared/ui/skeleton";

import { createMatch, fetchJob, jobQueryKey, matchQueryKey } from "../api";
import { ResumeObstacle } from "./components/resume-obstacle";
import { dropJobDraft, keepJobDraft, readJobDraft } from "./job-draft";
import type { NewMatch, ResumeOption, SavedJob } from "./new-match";
import { NewMatchPage } from "./new-match-page";
import { confirmedResumes, resumeObstacle } from "./resume-choice";

type NewMatchScreenProps = { resumeId?: string; jobId?: string };

export function NewMatchSkeleton() {
  return (
    <div role="status" aria-label="Carregando a nova análise" className="mx-auto max-w-2xl">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="mt-3 h-6 w-full" />
      <Skeleton className="mt-8 h-40 w-full rounded-2xl" />
      <Skeleton className="mt-8 h-56 w-full rounded-2xl" />
    </div>
  );
}

function backTo(jobId?: string) {
  return jobId
    ? { href: `/vagas/${jobId}`, label: "Voltar para a vaga" }
    : { href: "/painel", label: "Painel" };
}

type NewMatchFormProps = {
  userId: string;
  resumes: ResumeOption[];
  unconfirmedCount: number;
  resumeId?: string;
  savedJob?: SavedJob;
};

function NewMatchForm({
  userId,
  resumes,
  unconfirmedCount,
  resumeId,
  savedJob,
}: NewMatchFormProps) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [draft] = useState(() => readJobDraft(userId));
  const wantedResumeId = resumeId ?? draft?.resumeId;
  const isFixingText = Boolean(draft?.resumeId);

  // The text of "Corrigir o texto" is applied once. The one kept for an upload stays until
  // the analysis is created.
  useEffect(() => {
    if (isFixingText) dropJobDraft();
  }, [isFixingText]);

  async function analyze({ resumeId: chosenId, description }: NewMatch) {
    const match = await createMatch(
      savedJob
        ? { resume_id: chosenId, job_id: savedJob.id }
        : { resume_id: chosenId, job_description: description },
    );
    dropJobDraft();
    queryClient.setQueryData(matchQueryKey(match.id), match);
    void queryClient.invalidateQueries({ queryKey: resumesQueryKey });
    // Whoever left while it was being sent is not pulled back.
    if (window.location.pathname === pathname) router.push(`/analises/${match.id}`);
  }

  function sendAnother(description: string) {
    if (savedJob || description.trim()) {
      keepJobDraft({ ownerId: userId, description, jobId: savedJob?.id });
    }
    router.push("/curriculos/novo");
  }

  return (
    <NewMatchPage
      resumes={resumes}
      unconfirmedCount={unconfirmedCount}
      initialResumeId={resumes.find(({ id }) => id === wantedResumeId)?.id}
      initialDescription={draft?.description}
      savedJob={savedJob}
      isContinuing={Boolean(resumeId && !savedJob && draft?.description && !isFixingText)}
      analyze={analyze}
      onSendAnother={sendAnother}
      back={backTo(savedJob?.id)}
      resumesHref="/curriculos"
    />
  );
}

export function NewMatchScreen({ resumeId, jobId }: NewMatchScreenProps) {
  const { user } = useCurrentUser();
  const resumesQuery = useResumes();
  const jobQuery = useQuery({
    queryKey: jobQueryKey(jobId ?? ""),
    queryFn: () => fetchJob(jobId ?? ""),
    enabled: Boolean(jobId),
  });
  const resumes = resumesQuery.data;
  const isMissingJob = Boolean(jobId) && !jobQuery.data;
  const error = (!resumes && resumesQuery.error) || (isMissingJob && jobQuery.error) || null;

  if (error && !isSessionExpired(error)) {
    return (
      <LoadError
        title="Não foi possível abrir a nova análise"
        onRetry={() => {
          void resumesQuery.refetch();
          if (jobId) void jobQuery.refetch();
        }}
        isRetrying={resumesQuery.isRefetching || jobQuery.isRefetching}
      />
    );
  }

  const confirmed = confirmedResumes(resumes ?? []);
  // A resume just confirmed may not be in the list kept from before.
  const isOutdated =
    resumeId !== undefined &&
    resumesQuery.isFetching &&
    !confirmed.some(({ id }) => id === resumeId);
  if (!user || !resumes || isOutdated || isMissingJob) return <NewMatchSkeleton />;

  if (confirmed.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <BackLink {...backTo(jobId)} />
        <h1 className="sr-only">Nova análise</h1>
        <ResumeObstacle {...resumeObstacle(resumes)} />
      </div>
    );
  }

  return (
    <NewMatchForm
      userId={user.id}
      resumes={confirmed}
      unconfirmedCount={resumes.filter(({ status }) => status === "ready_for_review").length}
      resumeId={resumeId}
      savedJob={jobQuery.data}
    />
  );
}
