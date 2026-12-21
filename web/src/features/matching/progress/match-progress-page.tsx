"use client";

import { useEffect, useRef } from "react";

import { BackLink } from "@/shared/components/back-link";
import { type Execution, isExecutionActive } from "@/shared/executions/api";
import { ExecutionProgress } from "@/shared/executions/components/execution-progress";
import type { StreamConnection } from "@/shared/executions/hooks/use-execution-stream";

import { type FoundJob, matchCopy, needsAnotherText } from "./match-copy";

type MatchProgressPageProps = {
  resumeTitle: string;
  found: FoundJob | null;
  execution: Execution;
  connection: StreamConnection;
  onReconnect: () => void;
  onRetry: () => void;
  isRetrying?: boolean;
  onSeeResult?: () => void;
  onFixText: () => void;
  isFixingText: boolean;
  fixTextError: string | null;
  back: { href: string; label: string };
  /** For who tried again, where the button that had the focus is gone. */
  focusTitle: boolean;
};

export function MatchProgressPage({
  resumeTitle,
  found,
  execution,
  connection,
  onReconnect,
  onRetry,
  isRetrying,
  onSeeResult,
  onFixText,
  isFixingText,
  fixTextError,
  back,
  focusTitle,
}: MatchProgressPageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const title = found ? (found.title ?? "Vaga sem cargo informado") : "Análise da vaga";

  useEffect(() => {
    if (focusTitle) titleRef.current?.focus();
  }, [focusTitle]);

  return (
    <div className="mx-auto max-w-2xl">
      <BackLink {...back} />

      <div aria-live="polite">
        <h1
          ref={titleRef}
          tabIndex={-1}
          className="mt-2 text-3xl leading-10 font-extrabold [overflow-wrap:anywhere] outline-none"
        >
          {title}
        </h1>
        {found?.company && <p className="mt-1 text-lg leading-7">{found.company}</p>}
        {!found && isExecutionActive(execution) && (
          <p className="mt-1 leading-7 text-muted-foreground">
            O cargo e a empresa aparecem aqui na primeira etapa.
          </p>
        )}
      </div>
      <p className="mt-1 text-sm leading-5 [overflow-wrap:anywhere] text-muted-foreground">
        Currículo {resumeTitle}
      </p>

      <div className="mt-6">
        <ExecutionProgress
          execution={execution}
          copy={matchCopy(found)}
          connection={connection}
          onReconnect={onReconnect}
          onRetry={onRetry}
          isRetrying={isRetrying}
          failureAction={
            needsAnotherText(execution.error_code)
              ? {
                  label: "Corrigir o texto",
                  onClick: onFixText,
                  isPending: isFixingText,
                  error: fixTextError,
                }
              : undefined
          }
          successAction={onSeeResult && { label: "Ver resultado", onClick: onSeeResult }}
        />
      </div>
    </div>
  );
}
