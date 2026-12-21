"use client";

import { ArrowRight, Check, Loader2, RotateCw, WifiOff, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef } from "react";

import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { type Execution, type ExecutionStatus, isExecutionActive, type StepStatus } from "../api";
import type { ExecutionCopy } from "../execution-copy";
import { errorMessage, formatDuration, stepLabel, stepStatusText } from "../execution-text";
import {
  announcement,
  currentStepIndex,
  dumoStateFor,
  secondsUntil,
  totalDuration,
} from "../execution-view";
import type { StreamConnection } from "../hooks/use-execution-stream";
import { useNow } from "../hooks/use-now";

const DUMO_FLIGHT = { type: "spring", stiffness: 140, damping: 18 } as const;

const DESCRIPTION_TONE: Partial<Record<ExecutionStatus, string>> = {
  retry_scheduled: "text-warning",
  failed: "text-danger",
};

function RetryCountdown({ execution }: { execution: Execution }) {
  const now = useNow(execution.next_attempt_at !== null);
  const seconds = execution.next_attempt_at ? secondsUntil(execution.next_attempt_at, now) : 0;
  const when = seconds > 0 ? `em ${formatDuration(seconds * 1000)}` : "agora";

  return (
    <>
      Uma etapa falhou. Nova tentativa {when} ({execution.attempt_number + 1} de{" "}
      {execution.max_attempts}).
    </>
  );
}

function heading(
  execution: Execution,
  copy: ExecutionCopy,
): { title: string; description: ReactNode } {
  const runningIndex = execution.steps.findIndex((step) => step.status === "running");
  switch (execution.status) {
    case "pending":
      return {
        title: "Na fila",
        description: `A ${copy.subject} começa assim que o processador ficar livre.`,
      };
    case "running":
      return {
        title: copy.runningTitle,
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
        title: copy.succeededTitle,
        description:
          duration === null
            ? "Todas as etapas terminaram."
            : `Levou ${formatDuration(duration)} desde o pedido.`,
      };
    }
    case "failed":
      return {
        title: `A ${copy.subject} não terminou`,
        description: errorMessage(execution.error_code, copy),
      };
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
      {status === "running" && (
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
      )}
    </span>
  );
}

function FlightRoute({ execution, copy }: { execution: Execution; copy: ExecutionCopy }) {
  const currentIndex = currentStepIndex(execution.steps);

  return (
    <ol className="mt-6" aria-label={`Etapas da ${copy.subject}`}>
      {execution.steps.map((step, index) => (
        <li key={step.key} className="relative flex min-h-18 items-start gap-4 py-2">
          {index < execution.steps.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute top-6 -bottom-6 left-[15px] border-l-2 border-dashed border-brand-200"
            />
          )}
          <StepMarker status={step.status} />
          <div className="min-w-0 flex-1 pt-1">
            <p className="leading-6 font-semibold">{stepLabel(step.key, copy)}</p>
            {copy.steps[step.key]?.description && (
              <p className="leading-6 text-pretty">{copy.steps[step.key]?.description}</p>
            )}
            <p
              className={cn(
                "text-sm leading-5",
                step.status === "failed" ? "text-danger" : "text-muted-foreground",
              )}
            >
              {stepStatusText(step, execution.status)}
            </p>
          </div>
          <div className="w-14 shrink-0 self-center sm:w-16">
            {index === currentIndex && (
              <motion.div layoutId="execution-dumo" transition={DUMO_FLIGHT}>
                <AnimatedDumo state={dumoStateFor(execution.status)} className="w-full min-w-0" />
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
    <p
      role="status"
      className="flex shrink-0 items-center gap-2 text-sm leading-5 text-muted-foreground"
    >
      <Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
      Reconectando...
    </p>
  );
}

function ConnectionLostNotice({
  copy,
  onReconnect,
}: {
  copy: ExecutionCopy;
  onReconnect: () => void;
}) {
  return (
    <div
      role="alert"
      className="mt-5 flex flex-col gap-3 rounded-xl bg-muted p-4 sm:flex-row sm:items-center"
    >
      <WifiOff aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      <p className="flex-1 leading-6">
        A conexão com o servidor caiu. A {copy.subject} continua rodando; reconecte para ver o
        andamento.
      </p>
      <Button variant="outline" onClick={onReconnect} className="w-full sm:w-auto">
        Reconectar
      </Button>
    </div>
  );
}

function useRevealWhenFinished(status: ExecutionStatus) {
  const targetRef = useRef<HTMLButtonElement>(null);
  const previousStatus = useRef(status);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const isFinished = status === "failed" || status === "succeeded";
    if (isFinished && previousStatus.current !== status) {
      targetRef.current?.scrollIntoView({
        block: "nearest",
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    }
    previousStatus.current = status;
  }, [status, prefersReducedMotion]);

  return targetRef;
}

type FailureAction =
  | { label: string; href: string }
  | { label: string; onClick: () => void; isPending: boolean; error: string | null };

type ExecutionProgressProps = {
  execution: Execution;
  copy: ExecutionCopy;
  connection: StreamConnection;
  onReconnect: () => void;
  onRetry?: () => void;
  isRetrying?: boolean;
  /** Replaces "Tentar de novo" when trying again can only fail the same way. */
  failureAction?: FailureAction;
  successAction?: { label: string; onClick: () => void };
};

export function ExecutionProgress({
  execution,
  copy,
  connection,
  onReconnect,
  onRetry,
  isRetrying = false,
  failureAction,
  successAction,
}: ExecutionProgressProps) {
  const { title, description } = heading(execution, copy);
  const finalActionRef = useRevealWhenFinished(execution.status);

  return (
    <section
      aria-labelledby="execution-title"
      className="rounded-2xl border border-border bg-card p-5 md:p-6"
    >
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
        {announcement(execution, copy)}
      </p>

      {copy.leaveNotice && isExecutionActive(execution) && (
        <p className="mt-4 rounded-xl bg-brand-50 px-4 py-3 leading-6 text-pretty">
          {copy.leaveNotice}
        </p>
      )}

      {connection === "lost" && <ConnectionLostNotice copy={copy} onReconnect={onReconnect} />}

      <FlightRoute execution={execution} copy={copy} />

      {execution.status === "failed" && failureAction && "href" in failureAction && (
        <Button asChild ref={finalActionRef} className="mt-4 w-full scroll-mb-6 sm:w-auto">
          <Link href={failureAction.href}>{failureAction.label}</Link>
        </Button>
      )}

      {execution.status === "failed" && failureAction && "onClick" in failureAction && (
        <>
          <Button
            ref={finalActionRef}
            onClick={failureAction.isPending ? undefined : failureAction.onClick}
            aria-disabled={failureAction.isPending}
            className="mt-4 w-full scroll-mb-6 aria-disabled:opacity-80 sm:w-auto"
          >
            {failureAction.isPending && (
              <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
            )}
            {failureAction.label}
          </Button>
          {failureAction.error && (
            <p role="alert" className="mt-3 leading-6 font-medium text-danger">
              {failureAction.error}
            </p>
          )}
        </>
      )}

      {execution.status === "failed" && onRetry && !failureAction && (
        <Button
          ref={finalActionRef}
          onClick={isRetrying ? undefined : onRetry}
          aria-disabled={isRetrying}
          className="mt-4 w-full scroll-mb-6 sm:w-auto"
        >
          <RotateCw aria-hidden="true" className={isRetrying ? "animate-spin" : undefined} />
          Tentar de novo
        </Button>
      )}

      {execution.status === "succeeded" && successAction && (
        <Button
          ref={finalActionRef}
          onClick={successAction.onClick}
          className="mt-4 w-full scroll-mb-6 sm:w-auto"
        >
          {successAction.label}
          <ArrowRight aria-hidden="true" />
        </Button>
      )}
    </section>
  );
}
