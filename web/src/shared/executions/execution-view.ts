import type { DumoState } from "@/shared/components/brand/dumo";

import type { Execution, ExecutionStatus, ExecutionStep } from "./api";
import type { ExecutionCopy } from "./execution-copy";
import { errorMessage, formatDuration, stepLabel } from "./execution-text";

const DUMO_STATE: Record<ExecutionStatus, DumoState> = {
  pending: "processing",
  running: "processing",
  retry_scheduled: "uncertain",
  succeeded: "success",
  failed: "error",
};

export function dumoStateFor(status: ExecutionStatus): DumoState {
  return DUMO_STATE[status];
}

/** The step the Dumo stands next to: the one running, the one that failed, or the last one. */
export function currentStepIndex(steps: ExecutionStep[]): number {
  const active = steps.findIndex((step) => step.status === "running" || step.status === "failed");
  if (active !== -1) return active;
  const firstPending = steps.findIndex((step) => step.status === "pending");
  return firstPending === -1 ? steps.length - 1 : Math.max(firstPending - 1, 0);
}

export function totalDuration(execution: Execution): number | null {
  const lastFinished = execution.steps.at(-1)?.finished_at;
  return lastFinished ? Date.parse(lastFinished) - Date.parse(execution.created_at) : null;
}

/** Whole seconds left until a moment, never negative: 4.2 s left reads as 5 s. */
export function secondsUntil(moment: string, now: number): number {
  return Math.max(Math.ceil((Date.parse(moment) - now) / 1000), 0);
}

/** The wait as scheduled, from the failure to the next attempt; stable, unlike a countdown. */
export function retryDelayText(execution: Execution): string {
  const failedAt = execution.steps.find((step) => step.status === "failed")?.finished_at;
  if (!failedAt || !execution.next_attempt_at) return "em instantes";
  const delay = Date.parse(execution.next_attempt_at) - Date.parse(failedAt);
  return `em ${formatDuration(Math.round(delay / 1000) * 1000)}`;
}

/** What screen readers hear when the state changes. */
export function announcement(execution: Execution, copy: ExecutionCopy): string {
  const running = execution.steps.find((step) => step.status === "running");
  switch (execution.status) {
    case "pending":
      return `A ${copy.subject} está na fila.`;
    case "running":
      return running ? `${stepLabel(running.key, copy)}.` : `A ${copy.subject} começou.`;
    case "retry_scheduled":
      return `Uma etapa falhou. Tentativa ${execution.attempt_number + 1} de ${
        execution.max_attempts
      } ${retryDelayText(execution)}.`;
    case "succeeded":
      return `${copy.succeededTitle}.`;
    case "failed":
      return `A ${copy.subject} não terminou. ${errorMessage(execution.error_code, copy)}`;
  }
}
