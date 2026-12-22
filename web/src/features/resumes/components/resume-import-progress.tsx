"use client";

import { type Execution, isExecutionActive } from "@/shared/executions/api";
import { ExecutionProgress } from "@/shared/executions/components/execution-progress";
import type { StreamConnection } from "@/shared/executions/hooks/use-execution-stream";

import { resumeImportCopy } from "../import-copy";
import { withReturnPath } from "../return-path";
import { ReviewPreview } from "./review-preview";

type ResumeImportProgressProps = {
  resumeTitle: string;
  execution: Execution;
  connection: StreamConnection;
  onReconnect: () => void;
  onRetry: () => void;
  isRetrying?: boolean;
  onReview: () => void;
  returnPath: string | null;
};

export function ResumeImportProgress({
  resumeTitle,
  execution,
  connection,
  onReconnect,
  onRetry,
  isRetrying,
  onReview,
  returnPath,
}: ResumeImportProgressProps) {
  return (
    <div className="grid gap-8">
      <ExecutionProgress
        execution={execution}
        copy={resumeImportCopy(resumeTitle)}
        connection={connection}
        onReconnect={onReconnect}
        onRetry={onRetry}
        isRetrying={isRetrying}
        failureAction={
          execution.error_code === "resume_no_text"
            ? {
                label: "Enviar outro arquivo",
                href: withReturnPath("/curriculos/novo", returnPath),
              }
            : undefined
        }
        successAction={{ label: "Revisar dados", onClick: onReview }}
      />
      {execution.status !== "failed" && <ReviewPreview isReading={isExecutionActive(execution)} />}
    </div>
  );
}
