import type { Execution, ExecutionStatus, StepStatus } from "@/shared/executions/api";

const STEP_KEYS = ["analyzing_job", "comparing_requirements", "checking_result"];
const STEP_DURATIONS_MS = [4200, 7600, 400];
const RETRY_DELAY_MS = 30_000;

export type Moment = {
  label: string;
  status: ExecutionStatus;
  steps: StepStatus[];
  error?: string;
};

const queued: Moment = {
  label: "Na fila",
  status: "pending",
  steps: ["pending", "pending", "pending"],
};
const firstStep: Moment = {
  label: "Etapa 1",
  status: "running",
  steps: ["running", "pending", "pending"],
};
const secondStep: Moment = {
  label: "Etapa 2",
  status: "running",
  steps: ["succeeded", "running", "pending"],
};
const thirdStep: Moment = {
  label: "Etapa 3",
  status: "running",
  steps: ["succeeded", "succeeded", "running"],
};
const finished: Moment = {
  label: "Concluída",
  status: "succeeded",
  steps: ["succeeded", "succeeded", "succeeded"],
};
const notAJob: Moment = {
  label: "Não é uma vaga",
  status: "failed",
  steps: ["failed", "pending", "pending"],
  error: "not_a_job_posting",
};
const withoutRequirements: Moment = {
  ...notAJob,
  label: "Vaga sem requisitos",
  error: "job_without_requirements",
};
const failed: Moment = {
  label: "Falha no modelo",
  status: "failed",
  steps: ["succeeded", "failed", "pending"],
  error: "llm_unavailable",
};
const retrying: Moment = {
  label: "Nova tentativa",
  status: "retry_scheduled",
  steps: ["succeeded", "failed", "pending"],
};

export const moments = [
  queued,
  firstStep,
  secondStep,
  thirdStep,
  finished,
  retrying,
  failed,
  notAJob,
  withoutRequirements,
];

const QUEUE_MS = 1200;

/** What the analysis goes through after the button, by the way it ends. */
export const endings: { label: string; timeline: [Moment, number][]; last: Moment }[] = [
  {
    label: "Chega ao resultado",
    timeline: [
      [queued, QUEUE_MS],
      [firstStep, 3000],
      [secondStep, 4000],
      [thirdStep, 1200],
    ],
    last: finished,
  },
  {
    label: "O texto não é uma vaga",
    timeline: [
      [queued, QUEUE_MS],
      [firstStep, 2500],
    ],
    last: notAJob,
  },
  {
    label: "A vaga não tem requisitos",
    timeline: [
      [queued, QUEUE_MS],
      [firstStep, 2500],
    ],
    last: withoutRequirements,
  },
  {
    label: "O modelo falha",
    timeline: [
      [queued, QUEUE_MS],
      [firstStep, 2500],
      [secondStep, 2500],
    ],
    last: failed,
  },
];

export function simulateMatch({ status, steps, error }: Moment, now = Date.now()): Execution {
  const createdAt = now - 13_000;
  let clock = createdAt;
  return {
    id: "simulated",
    flow_type: "match.analyze",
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
