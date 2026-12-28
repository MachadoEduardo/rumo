import type { ExecutionPublic, ExecutionStatus, ExecutionStepPublic } from "@/shared/api";
import { apiRequest } from "@/shared/lib/api-client";

export type { ExecutionStatus };
export type { StepStatus } from "@/shared/api";

export type Execution = ExecutionPublic;

export type ExecutionStep = ExecutionStepPublic;

const ACTIVE_STATUSES: readonly ExecutionStatus[] = ["pending", "running", "retry_scheduled"];

export function isExecutionActive(execution: Execution): boolean {
  return ACTIVE_STATUSES.includes(execution.status);
}

export function executionQueryKey(executionId: string) {
  return ["executions", executionId] as const;
}

export function executionEventsUrl(executionId: string): string {
  return `/api/executions/${executionId}/events`;
}

export function fetchExecution(executionId: string): Promise<Execution> {
  return apiRequest<Execution>(`/executions/${executionId}`);
}
