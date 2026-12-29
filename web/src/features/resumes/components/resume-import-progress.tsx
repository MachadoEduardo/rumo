"use client";

import { type Execution, isExecutionActive } from "@/shared/executions/api";
import { ExecutionProgress } from "@/shared/executions/components/execution-progress";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";

import { resumeImportCopy } from "../import-copy";
import { withReturnPath } from "../return-path";
import { ReviewPreview } from "./review-preview";

type ResumeImportProgressProps = {
  resumeTitle: string;
  execution: Execution;
  isReconnecting: boolean;
  onRetry: () => void;
  isRetrying?: boolean;
  onReview: () => void;
  returnPath: string | null;
};

export function ResumeImportProgress({
  resumeTitle,
  execution,
  isReconnecting,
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
        isReconnecting={isReconnecting}
        onRetry={IS_DEMO_MODE ? undefined : onRetry}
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
