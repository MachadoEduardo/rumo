"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { BackLink } from "@/shared/components/back-link";
import { PageTitle } from "@/shared/components/page-title";
import { RetryButton } from "@/shared/components/retry-button";
import { type Execution, isExecutionActive } from "@/shared/executions/api";
import { useFollowedExecution } from "@/shared/executions/hooks/use-followed-execution";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";

import { type ResumeDetail, resumesQueryKey } from "../api";
import { useImportResumeAgain } from "../hooks/use-resumes";
import { ResumeImportProgress } from "./resume-import-progress";

type FollowedImportProps = {
  resume: ResumeDetail;
  execution: Execution;
  onRetry: () => void;
  isRetrying: boolean;
  onReview: () => void;
  returnPath: string | null;
};

function FollowedImport({
  resume,
  execution,
  onRetry,
  isRetrying,
  onReview,
  returnPath,
}: FollowedImportProps) {
  const queryClient = useQueryClient();
  const { execution: current, isReconnecting, isGone } = useFollowedExecution(execution);
  const justFinished = resume.status === "importing" && !isExecutionActive(current);

  useEffect(() => {
    if (justFinished || isGone) {
      void queryClient.invalidateQueries({ queryKey: resumesQueryKey });
    }
  }, [justFinished, isGone, queryClient]);

  return (
    <ResumeImportProgress
      resumeTitle={resume.title}
      execution={current}
      isReconnecting={isReconnecting}
      onRetry={onRetry}
      isRetrying={isRetrying}
      onReview={onReview}
      returnPath={returnPath}
    />
  );
}

/** The queue refused the last try, so there is no execution to follow. */
function ImportNotStarted({ onRetry, isRetrying }: { onRetry: () => void; isRetrying: boolean }) {
  return (
    <div role="alert" className="rounded-2xl border border-border bg-card p-5 md:p-6">
      <h2 className="text-xl leading-7 font-bold">A leitura não começou</h2>
      <p className="mt-1 leading-6 text-muted-foreground">
        O arquivo está guardado. Tente de novo para o Rumo ler seus dados.
      </p>
      {!IS_DEMO_MODE && (
        <RetryButton onRetry={onRetry} isRetrying={isRetrying} className="mt-4 w-full sm:w-auto" />
      )}
    </div>
  );
}

type ResumeImportProps = {
  resume: ResumeDetail;
  onReview: () => void;
  back: { href: string; label: string };
  returnPath: string | null;
};

export function ResumeImport({ resume, onReview, back, returnPath }: ResumeImportProps) {
  const importAgain = useImportResumeAgain(resume.id);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const retry = () =>
    importAgain.mutate(undefined, {
      // The retry button leaves the page with the failed attempt and would drop the focus.
      onSuccess: () => titleRef.current?.focus(),
      onError: (error) => toast.error(error.message),
    });

  return (
    <div className="mx-auto max-w-2xl">
      <BackLink {...back} />
      <PageTitle ref={titleRef} tabIndex={-1} className="mt-2">
        {resume.title}
      </PageTitle>
      <div className="mt-6">
        {resume.execution ? (
          <FollowedImport
            key={resume.execution.id}
            resume={resume}
            execution={resume.execution}
            onRetry={retry}
            isRetrying={importAgain.isPending}
            onReview={onReview}
            returnPath={returnPath}
          />
        ) : (
          <ImportNotStarted onRetry={retry} isRetrying={importAgain.isPending} />
        )}
      </div>
    </div>
  );
}
