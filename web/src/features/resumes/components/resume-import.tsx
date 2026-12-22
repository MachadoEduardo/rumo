"use client";

import { useQueryClient } from "@tanstack/react-query";
import { RotateCw } from "lucide-react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { BackLink } from "@/shared/components/back-link";
import { type Execution, isExecutionActive } from "@/shared/executions/api";
import { useExecutionStream } from "@/shared/executions/hooks/use-execution-stream";
import { Button } from "@/shared/ui/button";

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
  const { query, connection, reconnect } = useExecutionStream(execution.id);
  const current = query.data ?? execution;
  const justFinished = resume.status === "importing" && !isExecutionActive(current);

  useEffect(() => {
    if (justFinished) void queryClient.invalidateQueries({ queryKey: resumesQueryKey });
  }, [justFinished, queryClient]);

  return (
    <ResumeImportProgress
      resumeTitle={resume.title}
      execution={current}
      connection={connection}
      onReconnect={reconnect}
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
      <h1
        ref={titleRef}
        tabIndex={-1}
        className="mt-2 text-3xl leading-10 font-extrabold [overflow-wrap:anywhere] outline-none"
      >
        {resume.title}
      </h1>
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
