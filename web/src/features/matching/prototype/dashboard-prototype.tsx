"use client";

import { type ComponentProps, useState } from "react";

import { LoadError } from "@/shared/components/load-error";

import { MatchesDashboard, MatchesDashboardSkeleton } from "../dashboard/matches-dashboard";
import { Choices } from "./choices";
import {
  jobBeingAnalyzed,
  jobBeingRead,
  jobWithFailedMatch,
  latestMatches,
  manyJobs,
} from "./job-samples";
import { PrototypeControls } from "./prototype-controls";

const RESUMES = "/curriculos";
const NEW_MATCH = "/prototipos/analises/nova";

type Sample = Pick<
  ComponentProps<typeof MatchesDashboard>,
  "obstacle" | "resumesToReview" | "matches"
>;
type Scenario = { label: string; view: Sample | "loading" | "error" };

const finished = latestMatches(manyJobs);
const withRunning = [jobBeingAnalyzed.matches[0], ...finished];
const resumesToReview = [
  { id: "r1", title: "Curriculo-Patricia-Nunes-Analista-de-Dados-versao-final-revisada" },
];
const ready: Sample = { obstacle: null, resumesToReview: [], matches: finished };
const empty: Sample = { ...ready, matches: [] };

const scenarios: Scenario[] = [
  { label: "Com análises", view: ready },
  { label: "Com análises e currículo por conferir", view: { ...ready, resumesToReview } },
  { label: "Análise em andamento", view: { ...ready, matches: withRunning } },
  { label: "Todas as pendências", view: { ...ready, resumesToReview, matches: withRunning } },
  { label: "Primeira análise em andamento", view: { ...ready, matches: jobBeingRead.matches } },
  { label: "Currículo confirmado, sem análises", view: empty },
  {
    label: "Só uma análise que falhou",
    view: { ...empty, matches: jobWithFailedMatch.matches },
  },
  {
    label: "Análise que falhou e currículo por conferir",
    view: {
      obstacle: "to-review",
      resumesToReview,
      matches: jobWithFailedMatch.matches,
    },
  },
  {
    label: "Um confirmado e um por conferir, sem análises",
    view: { ...empty, resumesToReview },
  },
  {
    label: "Só currículo por conferir",
    view: { ...empty, obstacle: "to-review", resumesToReview },
  },
  { label: "Só currículo em leitura", view: { ...empty, obstacle: "importing" } },
  { label: "Só leitura que falhou", view: { ...empty, obstacle: "import-failed" } },
  { label: "Nenhum currículo", view: { ...empty, obstacle: "none-sent" } },
  { label: "Carregando", view: "loading" },
  { label: "Erro ao carregar", view: "error" },
];

export function DashboardPrototype() {
  const [scenario, setScenario] = useState(scenarios[0]);
  const { view } = scenario;

  function open(next: Scenario) {
    setScenario(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function screen() {
    if (view === "loading") return <MatchesDashboardSkeleton />;
    if (view === "error") {
      return (
        <LoadError
          title="Não foi possível carregar seu painel"
          onRetry={() => open(scenarios[0])}
          isRetrying={false}
        />
      );
    }
    const isDone = (id: string) => view.matches.find((match) => match.id === id)?.status === "done";
    return (
      <MatchesDashboard
        {...view}
        firstName="Patricia"
        hrefs={{
          newMatch: NEW_MATCH,
          jobs: "/prototipos/vagas",
          match: (id) => (isDone(id) ? "/prototipos/analises/resultado" : NEW_MATCH),
          resume: () => RESUMES,
          obstacle: view.obstacle === "none-sent" ? "/curriculos/novo" : RESUMES,
        }}
      />
    );
  }

  return (
    <>
      <PrototypeControls current={scenario.label}>
        <Choices title="Situação" options={scenarios} current={scenario} onChoose={open} />
      </PrototypeControls>
      {screen()}
    </>
  );
}
