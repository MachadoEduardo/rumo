import type { Execution, ExecutionStatus, StepStatus } from "@/shared/executions/api";

const STEP_KEYS = ["reading_document", "extracting_resume", "checking_extraction"];
const STEP_DURATIONS_MS = [1200, 8400, 300];
const RETRY_DELAY_MS = 30_000;
// The first render also happens at build time, where reading the clock is not allowed.
export const FIRST_RENDER_TIME = Date.parse("2026-12-15T13:00:00.000Z");

export type ImportScenario = {
  label: string;
  status: ExecutionStatus;
  steps: StepStatus[];
  error?: string;
};

export const importScenarios: ImportScenario[] = [
  { label: "Na fila", status: "pending", steps: ["pending", "pending", "pending"] },
  { label: "Etapa 1", status: "running", steps: ["running", "pending", "pending"] },
  { label: "Etapa 2", status: "running", steps: ["succeeded", "running", "pending"] },
  { label: "Etapa 3", status: "running", steps: ["succeeded", "succeeded", "running"] },
  { label: "Nova tentativa", status: "retry_scheduled", steps: ["succeeded", "failed", "pending"] },
  {
    label: "Falha",
    status: "failed",
    steps: ["failed", "pending", "pending"],
    error: "resume_no_text",
  },
  { label: "Concluída", status: "succeeded", steps: ["succeeded", "succeeded", "succeeded"] },
];

export function simulateExecution(
  { status, steps, error }: ImportScenario,
  now = Date.now(),
): Execution {
  const createdAt = now - 10_000;
  let clock = createdAt;
  return {
    id: "simulated",
    flow_type: "resume.import",
    status,
    attempt_number: 1,
    max_attempts: 3,
    next_attempt_at:
      status === "retry_scheduled" ? new Date(now + RETRY_DELAY_MS).toISOString() : null,
    error_code: error ?? null,
    created_at: new Date(createdAt).toISOString(),
    steps: steps.map((stepStatus, index) => {
      const startedAt = clock;
      clock += STEP_DURATIONS_MS[index];
      const isFinished = stepStatus === "succeeded" || stepStatus === "failed";
      return {
        key: STEP_KEYS[index],
        status: stepStatus,
        started_at: stepStatus === "pending" ? null : new Date(startedAt).toISOString(),
        finished_at: isFinished ? new Date(clock).toISOString() : null,
      };
    }),
  };
}
