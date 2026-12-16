"use client";

import { type MouseEvent, useState } from "react";

import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { LoadError } from "@/shared/components/load-error";
import { ApiError, NetworkError } from "@/shared/lib/api-client";

import { JobPage, JobPageSkeleton } from "../jobs/job-page";
import { JobsPage } from "../jobs/jobs-page";
import type { JobDetail } from "../match-summary";
import { Choices } from "./choices";
import * as samples from "./job-samples";
import { PrototypeControls } from "./prototype-controls";

const REQUEST_MS = 700;
const LIST = "#lista";
const JOB = "#vaga-";
const NEW_MATCH = "/prototipos/analises/nova";

type ListView = { label: string; list: JobDetail[] | "loading" | "error" };
type JobView = { label: string; job: JobDetail | "loading" | "error" | "not-found" };
type View = ListView | JobView;

const listViews: ListView[] = [
  { label: "Várias vagas", list: samples.manyJobs },
  {
    label: "Análise em andamento",
    list: [samples.jobBeingRead, samples.jobBeingAnalyzed, samples.jobWithOneMatch],
  },
  { label: "Lista vazia", list: [] },
  { label: "Carregando a lista", list: "loading" },
  { label: "Erro na lista", list: "error" },
];

const jobViews: JobView[] = [
  { label: "Várias análises", job: samples.jobWithSeveralMatches },
  { label: "Uma análise", job: samples.jobWithOneMatch },
  { label: "Sem análise", job: samples.jobWithoutMatches },
  { label: "Primeira análise em andamento", job: samples.jobBeingRead },
  { label: "Outra análise em andamento", job: samples.jobBeingAnalyzed },
  { label: "Análise que falhou", job: samples.jobWithFailedMatch },
  { label: "Sem cargo e sem nota", job: samples.jobWithoutNames },
  { label: "Nomes longos", job: samples.jobWithLongNames },
  { label: "Carregando a vaga", job: "loading" },
  { label: "Erro na vaga", job: "error" },
  { label: "Vaga não encontrada", job: "not-found" },
];

const answers: { label: string; error: () => Error | null }[] = [
  { label: "Funciona", error: () => null },
  { label: "Sem conexão", error: () => new NetworkError() },
  {
    label: "Exclusão recusada por análise em andamento",
    error: () =>
      new ApiError(
        409,
        "execution_in_progress",
        "Há uma análise em andamento. Espere terminar para excluir.",
      ),
  },
];

export function JobsPrototype() {
  const [view, setView] = useState<View>(listViews[0]);
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState(answers[0]);

  function open(next: View) {
    setView(next);
    setRound((current) => current + 1);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openLink(event: MouseEvent) {
    const href = (event.target as Element).closest("a")?.getAttribute("href");
    if (href !== LIST && !href?.startsWith(JOB)) return;
    event.preventDefault();
    const found = jobViews.find(({ job }) => typeof job !== "string" && `${JOB}${job.id}` === href);
    open(found ?? listViews[0]);
  }

  async function request() {
    await new Promise((resolve) => setTimeout(resolve, REQUEST_MS));
    const error = answer.error();
    if (error) throw error;
  }

  function listScreen({ list }: ListView) {
    if (list === "error") {
      return (
        <LoadError
          title="Não foi possível carregar suas vagas"
          onRetry={() => open(listViews[0])}
          isRetrying={false}
        />
      );
    }
    return (
      <JobsPage
        jobs={list === "loading" ? undefined : list.map(samples.toSummary)}
        hrefs={{ newMatch: NEW_MATCH, job: (id) => `${JOB}${id}` }}
      />
    );
  }

  function jobScreen({ label, job }: JobView) {
    if (job === "loading") return <JobPageSkeleton />;
    if (job === "error") {
      return (
        <LoadError
          title="Não foi possível carregar a vaga"
          onRetry={() => open(jobViews[0])}
          isRetrying={false}
        />
      );
    }
    if (job === "not-found") {
      return (
        <GuidedEmptyState
          title="Não encontramos essa vaga"
          description="Ela pode ter sido excluída, ou o endereço está incompleto."
          action={{ label: "Ver vagas", href: LIST }}
          dumoState="uncertain"
        />
      );
    }
    const isDone = (id: string) => job.matches.find((match) => match.id === id)?.status === "done";
    return (
      <JobPage
        key={round}
        job={job}
        onRename={async (names) => {
          await request();
          setView({ label, job: { ...job, ...names } });
        }}
        onDelete={request}
        onDeleted={() =>
          open({
            label: "Depois de excluir",
            list: samples.manyJobs.filter(({ id }) => id !== job.id),
          })
        }
        hrefs={{
          jobs: LIST,
          newMatch: `${NEW_MATCH}?vaga`,
          match: (id) => (isDone(id) ? "/prototipos/analises/resultado" : NEW_MATCH),
        }}
      />
    );
  }

  return (
    <div onClickCapture={openLink}>
      <PrototypeControls current={view.label}>
        <Choices
          title="Lista de vagas"
          options={listViews}
          current={"list" in view ? view : null}
          onChoose={open}
        />
        <Choices
          title="Página da vaga"
          options={jobViews}
          current={"job" in view ? view : null}
          onChoose={open}
        />
        <Choices
          title="Ao salvar ou excluir"
          options={answers}
          current={answer}
          onChoose={setAnswer}
        />
      </PrototypeControls>
      {"list" in view ? listScreen(view) : jobScreen(view)}
    </div>
  );
}
