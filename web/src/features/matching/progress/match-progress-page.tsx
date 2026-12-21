"use client";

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
  onSeeResult: () => void;
  hrefs: { jobs: string; fixText: string };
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
  hrefs,
}: MatchProgressPageProps) {
  const title = found ? (found.title ?? "Vaga sem cargo informado") : "Análise da vaga";

  return (
    <div className="mx-auto max-w-2xl">
      <BackLink href={hrefs.jobs} label="Vagas" />

      <div aria-live="polite">
        <h1 className="mt-2 text-3xl leading-10 font-extrabold [overflow-wrap:anywhere]">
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
              ? { label: "Corrigir o texto", href: hrefs.fixText }
              : undefined
          }
          successAction={{ label: "Ver resultado", onClick: onSeeResult }}
        />
      </div>
    </div>
  );
}
