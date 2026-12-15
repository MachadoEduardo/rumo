"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";

import { ResumeImportProgress } from "./components/resume-import-progress";
import {
  FIRST_RENDER_TIME,
  type ImportScenario,
  importScenarios as scenarios,
  simulateExecution,
} from "./prototype/import-simulation";

export function ImportDemonstrationPage() {
  const [selected, setSelected] = useState(scenarios[0].label);
  const [execution, setExecution] = useState(() =>
    simulateExecution(scenarios[0], FIRST_RENDER_TIME),
  );

  function show(scenario: ImportScenario) {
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
