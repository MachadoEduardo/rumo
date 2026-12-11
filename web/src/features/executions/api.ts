import { apiRequest } from "@/shared/lib/api-client";

export type ExecutionStatus = "pending" | "running" | "retry_scheduled" | "succeeded" | "failed";
export type StepStatus = "pending" | "running" | "succeeded" | "failed";

export type ExecutionStep = {
  key: string;
  status: StepStatus;
  started_at: string | null;
  finished_at: string | null;
};

export type Execution = {
  id: string;
  flow_type: string;
  status: ExecutionStatus;
  attempt_number: number;
  max_attempts: number;
  next_attempt_at: string | null;
  error_code: string | null;
  created_at: string;
  steps: ExecutionStep[];
};

export type DemoOutcome = "success" | "fail_once" | "fail";

const ACTIVE_STATUSES: readonly ExecutionStatus[] = ["pending", "running", "retry_scheduled"];

export function isExecutionActive(execution: Execution): boolean {
  return ACTIVE_STATUSES.includes(execution.status);
}

export const activeExecutionQueryKey = ["executions", "active"] as const;

export function executionQueryKey(executionId: string) {
  return ["executions", executionId] as const;
}

export function executionEventsUrl(executionId: string): string {
  return `/api/executions/${executionId}/events`;
}

export async function fetchActiveExecution(): Promise<Execution | null> {
  // 204 means no active execution; the client turns it into undefined.
  return (await apiRequest<Execution | undefined>("/executions/active")) ?? null;
}

export function fetchExecution(executionId: string): Promise<Execution> {
  return apiRequest<Execution>(`/executions/${executionId}`);
}

export function startDemoExecution(outcome: DemoOutcome): Promise<Execution> {
  return apiRequest<Execution>("/executions/demo", { method: "POST", body: { outcome } });
}
