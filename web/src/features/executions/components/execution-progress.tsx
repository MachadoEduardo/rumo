"use client";

import { Check, Loader2, RotateCw, WifiOff, X } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";

import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import type { DumoState } from "@/shared/components/brand/dumo";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import type { Execution, ExecutionStatus, ExecutionStep, StepStatus } from "../api";
import { errorMessage, formatDuration, stepLabel, stepStatusText } from "../execution-text";
import type { StreamConnection } from "../hooks/use-execution-stream";
import { useNow } from "../hooks/use-now";

const DUMO_FLIGHT = { type: "spring", stiffness: 140, damping: 18 } as const;

const DESCRIPTION_TONE: Partial<Record<ExecutionStatus, string>> = {
  retry_scheduled: "text-warning",
  failed: "text-danger",
};

const DUMO_STATE: Record<ExecutionStatus, DumoState> = {
  pending: "processing",
  running: "processing",
  retry_scheduled: "uncertain",
  succeeded: "success",
  failed: "error",
};

/** The step the Dumo stands next to: the one running, the one that failed, or the last one. */
function currentStepIndex(steps: ExecutionStep[]): number {
  const active = steps.findIndex((step) => step.status === "running" || step.status === "failed");
  if (active !== -1) return active;
  const firstPending = steps.findIndex((step) => step.status === "pending");
  return firstPending === -1 ? steps.length - 1 : Math.max(firstPending - 1, 0);
}

function totalDuration(execution: Execution): number | null {
  const lastFinished = execution.steps.at(-1)?.finished_at;
  return lastFinished ? Date.parse(lastFinished) - Date.parse(execution.created_at) : null;
}

function RetryCountdown({ execution }: { execution: Execution }) {
  const target = execution.next_attempt_at ? Date.parse(execution.next_attempt_at) : null;
  const now = useNow(target !== null);
  const seconds = target === null ? 0 : Math.ceil((target - now) / 1000);
  const when = seconds > 0 ? `em ${seconds} s` : "agora";

  return (
    <>
      Uma etapa falhou. Nova tentativa {when} ({execution.attempt_number + 1} de{" "}
      {execution.max_attempts}).
    </>
  );
}

function heading(execution: Execution): { title: string; description: ReactNode } {
  const runningIndex = execution.steps.findIndex((step) => step.status === "running");
  switch (execution.status) {
    case "pending":
      return {
        title: "Na fila",
        description: "A análise começa assim que o processador ficar livre.",
      };
    case "running":
      return {
        title: "Analisando",
        description:
          runningIndex === -1
            ? "Preparando as etapas."
            : `Etapa ${runningIndex + 1} de ${execution.steps.length}.`,
      };
    case "retry_scheduled":
      return { title: "Tentando de novo", description: <RetryCountdown execution={execution} /> };
    case "succeeded": {
      const duration = totalDuration(execution);
      return {
        title: "Análise concluída",
        description:
          duration === null
            ? "Todas as etapas terminaram."
            : `Levou ${formatDuration(duration)} desde o pedido.`,
      };
    }
    case "failed":
      return { title: "A análise não terminou", description: errorMessage(execution.error_code) };
  }
}

/** The wait as scheduled, from the failure to the next attempt; stable, unlike a countdown. */
function retryDelayText(execution: Execution): string {
  const failedAt = execution.steps.find((step) => step.status === "failed")?.finished_at;
  if (!failedAt || !execution.next_attempt_at) return "em instantes";
  const delay = Date.parse(execution.next_attempt_at) - Date.parse(failedAt);
  return `em ${formatDuration(Math.round(delay / 1000) * 1000)}`;
}

function announcement(execution: Execution): string {
  const running = execution.steps.find((step) => step.status === "running");
  switch (execution.status) {
    case "pending":
      return "Análise na fila.";
    case "running":
      return running ? `${stepLabel(running.key)}.` : "Análise começou.";
    case "retry_scheduled":
      return `Uma etapa falhou. Tentativa ${execution.attempt_number + 1} de ${
        execution.max_attempts
      } ${retryDelayText(execution)}.`;
    case "succeeded":
      return "Análise concluída.";
    case "failed":
      return `A análise não terminou. ${errorMessage(execution.error_code)}`;
  }
}

const markerStyles: Record<StepStatus, string> = {
  pending: "border-2 border-border bg-card",
  running: "border-2 border-primary bg-brand-50 text-primary",
  succeeded: "bg-success text-white",
  failed: "bg-danger text-white",
};

function StepMarker({ status }: { status: StepStatus }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-card",
        markerStyles[status],
      )}
    >
      {status === "succeeded" && <Check className="size-4" strokeWidth={3} />}
      {status === "failed" && <X className="size-4" strokeWidth={3} />}
      {status === "running" && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />}
    </span>
  );
}

function FlightRoute({ execution }: { execution: Execution }) {
  const currentIndex = currentStepIndex(execution.steps);

  return (
    <ol className="relative mt-6" aria-label="Etapas da análise">
      <span
        aria-hidden="true"
        className="absolute top-6 bottom-6 left-[15px] border-l-2 border-dashed border-brand-200"
      />
      {execution.steps.map((step, index) => (
        <li key={step.key} className="relative flex min-h-18 items-center gap-4 py-2">
          <StepMarker status={step.status} />
          <div className="min-w-0 flex-1">
            <p className="leading-6 font-semibold">{stepLabel(step.key)}</p>
            <p
              className={cn(
                "text-sm leading-5",
                step.status === "failed" ? "text-danger" : "text-muted-foreground",
              )}
            >
              {stepStatusText(step)}
            </p>
          </div>
          <div className="w-14 shrink-0 sm:w-16">
            {index === currentIndex && (
              <motion.div layoutId="execution-dumo" transition={DUMO_FLIGHT}>
                <AnimatedDumo state={DUMO_STATE[execution.status]} className="w-full min-w-0" />
              </motion.div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}


function ReconnectingBadge() {
  return (
    <p role="status" className="flex shrink-0 items-center gap-2 text-sm leading-5 text-muted-foreground">
      <Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
      Reconectando...
    </p>
  );
}

function ConnectionLostNotice({ onReconnect }: { onReconnect: () => void }) {
  return (
    <div role="alert" className="mt-5 flex flex-col gap-3 rounded-xl bg-muted p-4 sm:flex-row sm:items-center">
      <WifiOff aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      <p className="flex-1 leading-6">
        A conexão com o servidor caiu. A análise continua rodando; reconecte para ver o andamento.
      </p>
      <Button variant="outline" onClick={onReconnect} className="w-full sm:w-auto">
        Reconectar
      </Button>
    </div>
  );
}

type ExecutionProgressProps = {
  execution: Execution;
  connection: StreamConnection;
  onReconnect: () => void;
  onRetry?: () => void;
  isRetrying?: boolean;
};

export function ExecutionProgress({
  execution,
  connection,
  onReconnect,
  onRetry,
  isRetrying = false,
}: ExecutionProgressProps) {
  const { title, description } = heading(execution);

  return (
    <section aria-labelledby="execution-title" className="rounded-2xl border border-border bg-card p-5 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="execution-title" className="text-xl leading-7 font-bold">
            {title}
          </h2>
          <p
            className={cn(
              "mt-1 leading-6",
              DESCRIPTION_TONE[execution.status] ?? "text-muted-foreground",
            )}
          >
            {description}
          </p>
        </div>
        {connection === "reconnecting" && <ReconnectingBadge />}
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement(execution)}
      </p>

      {connection === "lost" && <ConnectionLostNotice onReconnect={onReconnect} />}

      <FlightRoute execution={execution} />

      {execution.status === "failed" && onRetry && (
        <Button onClick={onRetry} disabled={isRetrying} className="mt-4 w-full sm:w-auto">
          <RotateCw aria-hidden="true" className={isRetrying ? "animate-spin" : undefined} />
          Tentar de novo
        </Button>
      )}
    </section>
  );
}

export function ExecutionProgressSkeleton() {
  return (
    <div role="status" aria-label="Carregando o andamento" className="rounded-2xl border border-border bg-card p-5 md:p-6">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="mt-2 h-5 w-64 max-w-full" />
      <div className="mt-6 space-y-6">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center gap-4">
            <Skeleton className="size-8 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-48 max-w-full" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
