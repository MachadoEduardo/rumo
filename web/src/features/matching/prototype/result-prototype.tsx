"use client";

import { ChevronDown } from "lucide-react";
import { type MouseEvent, useState } from "react";
import { toast } from "sonner";

import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { LoadError } from "@/shared/components/load-error";
import { NetworkError } from "@/shared/lib/api-client";
import { Button } from "@/shared/ui/button";

import { ResultSkeleton } from "../result/components/result-skeleton";
import { ResultPage } from "../result/result-page";
import { evaluationCases } from "./evaluation-cases";
import {
  allMet,
  changedResume,
  newAnalysis,
  olderAnalysis,
  removedItems,
  uncertainItems,
  withoutScore,
} from "./result-samples";
import { type Sample, toResult } from "./scoring";

const SAVE_MS = 300;
const NOT_BUILT = "#tela-ainda-sem-prototipo";
const LATEST = "#mais-recente";

type Scenario = { label: string; view: Sample | "loading" | "error" | "not-found" };

const scoreScenarios: Scenario[] = [
  { label: "Média, 63", view: evaluationCases["dados-junior"] },
  { label: "Média, 71", view: evaluationCases["dados-senior"] },
  { label: "Média, 72", view: evaluationCases["tech-pleno"] },
  { label: "Boa, 76", view: evaluationCases["dados-pleno"] },
  { label: "Boa, 81", view: evaluationCases["tech-junior"] },
  { label: "Boa, 86", view: evaluationCases["tech-senior"] },
  { label: "Baixa, 26", view: evaluationCases.low },
];

const newAnalysisScenario: Scenario = { label: "Nova análise", view: newAnalysis };

const situationScenarios: Scenario[] = [
  { label: "Currículo alterado", view: changedResume },
  { label: "Há uma mais nova", view: olderAnalysis },
  newAnalysisScenario,
  { label: "Itens incertos", view: uncertainItems },
  { label: "Requisitos removidos", view: removedItems },
  { label: "Tudo atendido", view: allMet },
  { label: "Sem nota", view: withoutScore },
  { label: "Carregando", view: "loading" },
  { label: "Erro ao carregar", view: "error" },
  { label: "Não encontrada", view: "not-found" },
];

const savingOptions = [
  { label: "Salva", fails: false },
  { label: "Sem conexão", fails: true },
];

export function ResultPrototype() {
  const [scenario, setScenario] = useState(scoreScenarios[0]);
  const [sample, setSample] = useState(evaluationCases["dados-junior"] as Sample);
  const [round, setRound] = useState(0);
  const [saving, setSaving] = useState(savingOptions[0]);

  function open(next: Scenario) {
    setScenario(next);
    if (typeof next.view !== "string") setSample(next.view);
    setRound((current) => current + 1);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function change(current: Sample, id: string, changes: Partial<Sample["items"][number]>): Sample {
    return {
      ...current,
      items: current.items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    };
  }

  async function save(id: string, changes: Partial<Sample["items"][number]>) {
    await new Promise((resolve) => setTimeout(resolve, SAVE_MS));
    if (saving.fails) throw new NetworkError();
    setSample((current) => change(current, id, changes));
    return toResult(change(sample, id, changes));
  }

  async function answer(id: string, gap_answer: Sample["items"][number]["gap_answer"]) {
    const before = sample.items.find((item) => item.id === id)?.gap_answer ?? null;
    setSample((current) => change(current, id, { gap_answer }));
    try {
      return await save(id, { gap_answer });
    } catch (error) {
      setSample((current) => change(current, id, { gap_answer: before }));
      throw error;
    }
  }

  function explainMissingScreen(event: MouseEvent) {
    const link = (event.target as Element).closest("a");
    if (link?.hash !== NOT_BUILT && link?.hash !== LATEST) return;
    event.preventDefault();
    if (link.hash === LATEST) open(newAnalysisScenario);
    else toast("Esta tela ainda não tem protótipo.");
  }

  function options(group: Scenario[]) {
    return (
      <div className="mt-2 flex flex-wrap gap-2">
        {group.map((option) => (
          <Button
            key={option.label}
            variant={option === scenario ? "default" : "outline"}
            aria-pressed={option === scenario}
            onClick={() => open(option)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    );
  }

  return (
    <div onClickCapture={explainMissingScreen}>
      <details className="group mx-auto mb-8 max-w-5xl rounded-2xl bg-muted">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-5 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
          <span>Protótipo: {scenario.label}</span>
          <span className="flex items-center gap-2">
            Trocar
            <ChevronDown aria-hidden="true" className="size-5 group-open:rotate-180" />
          </span>
        </summary>
        <div className="px-5 pb-5">
          <p className="text-sm leading-5 text-muted-foreground">
            Estes controles não fazem parte da tela. Nada é gravado.
          </p>
          <h2 className="mt-4 font-sans text-sm leading-5 font-semibold">Nota</h2>
          {options(scoreScenarios)}
          <h2 className="mt-4 font-sans text-sm leading-5 font-semibold">Situação</h2>
          {options(situationScenarios)}
          <h2 className="mt-4 font-sans text-sm leading-5 font-semibold">
            Ao responder ou corrigir
          </h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {savingOptions.map((option) => (
              <Button
                key={option.label}
                variant={option === saving ? "default" : "outline"}
                aria-pressed={option === saving}
                onClick={() => setSaving(option)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>
      </details>

      {scenario.view === "loading" ? (
        <ResultSkeleton />
      ) : scenario.view === "error" ? (
        <LoadError
          title="Não foi possível carregar a análise"
          onRetry={() => open(scoreScenarios[0])}
          isRetrying={false}
        />
      ) : scenario.view === "not-found" ? (
        <GuidedEmptyState
          title="Não encontramos essa análise"
          description="Ela pode ter sido excluída, ou o endereço está incompleto."
          action={{ label: "Ver vagas", href: NOT_BUILT }}
          dumoState="uncertain"
        />
      ) : (
        <ResultPage
          key={round}
          result={toResult(sample)}
          onAnswer={(item, value) => answer(item.id, value)}
          onCorrect={(item, correction) => save(item.id, correction)}
          onAnalyzeAgain={() => {
            open(newAnalysisScenario);
            toast("No produto, o acompanhamento da análise aparece antes deste resultado.");
          }}
          hrefs={{
            jobs: NOT_BUILT,
            resume: "/prototipos/curriculos/revisao",
            newMatch: "/prototipos/analises/nova",
            latest: LATEST,
          }}
        />
      )}
    </div>
  );
}
