"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ResumeImportProgress } from "../components/resume-import-progress";
import { importScenarios, simulateExecution } from "./import-simulation";

const timeline = [
  { label: "Na fila", lastsMs: 1500 },
  { label: "Etapa 1", lastsMs: 1500 },
  { label: "Etapa 2", lastsMs: 4500 },
  { label: "Etapa 3", lastsMs: 1200 },
  { label: "Concluída", lastsMs: null },
].map(({ label, lastsMs }) => {
  const scenario = importScenarios.find((item) => item.label === label);
  if (!scenario) throw new Error(`Unknown scenario: ${label}`);
  return { scenario, lastsMs };
});

/** Plays an import from the queue to the end, as the worker would report it. */
export function SimulatedImport({ resumeTitle }: { resumeTitle: string }) {
  const [moment, setMoment] = useState(0);
  const [execution, setExecution] = useState(() => simulateExecution(timeline[0].scenario));
  const { lastsMs } = timeline[moment];

  useEffect(() => {
    if (lastsMs === null) return;
    const timer = window.setTimeout(() => {
      setMoment(moment + 1);
      setExecution(simulateExecution(timeline[moment + 1].scenario));
    }, lastsMs);
    return () => window.clearTimeout(timer);
  }, [moment, lastsMs]);

  return (
    <div className="mx-auto max-w-2xl">
      <ResumeImportProgress
        resumeTitle={resumeTitle}
        execution={execution}
        connection="live"
        onReconnect={() => undefined}
        onRetry={() => undefined}
        onReview={() => toast.info("A tela de revisão é a próxima a ser desenhada.")}
      />
    </div>
  );
}
