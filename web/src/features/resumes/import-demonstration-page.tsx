"use client";

import { useState } from "react";
import { toast } from "sonner";

import type { Execution, ExecutionStatus, StepStatus } from "@/shared/executions/api";
import { Button } from "@/shared/ui/button";

import { ResumeImportProgress } from "./components/resume-import-progress";

const STEP_KEYS = ["reading_document", "extracting_resume", "checking_extraction"];
const STEP_DURATIONS_MS = [1200, 8400, 300];
const RETRY_DELAY_MS = 30_000;
// The first render also happens at build time, where reading the clock is not allowed.
const FIRST_RENDER_TIME = Date.parse("2026-12-15T13:00:00.000Z");

type Scenario = { label: string; status: ExecutionStatus; steps: StepStatus[]; error?: string };

const scenarios: Scenario[] = [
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

function simulateExecution({ status, steps, error }: Scenario, now = Date.now()): Execution {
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

export function ImportDemonstrationPage() {
  const [selected, setSelected] = useState(scenarios[0].label);
  const [execution, setExecution] = useState(() =>
    simulateExecution(scenarios[0], FIRST_RENDER_TIME),
  );

  function show(scenario: Scenario) {
    setSelected(scenario.label);
    setExecution(simulateExecution(scenario));
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl leading-10 font-extrabold">Demonstração da leitura do currículo</h1>
      <p className="mt-2 leading-6 text-pretty text-muted-foreground">
        Cada botão mostra um estado da tela com dados simulados, sem worker nem banco. Esta página
        só existe em desenvolvimento.
      </p>

      <div role="group" aria-label="Estado da leitura" className="mt-6 flex flex-wrap gap-2">
        {scenarios.map((scenario) => {
          const isSelected = scenario.label === selected;
          return (
            <Button
              key={scenario.label}
              variant={isSelected ? "default" : "outline"}
              aria-pressed={isSelected}
              onClick={() => show(scenario)}
            >
              {scenario.label}
            </Button>
          );
        })}
      </div>

      <div className="mt-8">
        <ResumeImportProgress
          resumeTitle="curriculo-ana"
          execution={execution}
          connection="live"
          onReconnect={() => undefined}
          onRetry={() => show(scenarios[0])}
          onReview={() => toast.info("A tela de revisão ainda está em construção.")}
        />
      </div>
    </div>
  );
}
