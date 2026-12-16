"use client";

import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { type MouseEvent, useEffect, useState } from "react";
import { toast } from "sonner";

import type { Execution } from "@/shared/executions/api";
import type { StreamConnection } from "@/shared/executions/hooks/use-execution-stream";
import { ApiError, NetworkError } from "@/shared/lib/api-client";
import { Button } from "@/shared/ui/button";

import { BackLink } from "../components/back-link";
import { ConfirmedResumeBar } from "../new-match/components/confirmed-resume-bar";
import { ResumeObstacle } from "../new-match/components/resume-obstacle";
import type { ResumeObstacle as Obstacle, ResumeOption } from "../new-match/new-match";
import { NewMatchPage } from "../new-match/new-match-page";
import { MatchProgressPage } from "../progress/match-progress-page";
import { endings, type Moment, moments, simulateMatch } from "./match-simulation";
import {
  descriptionWith,
  foundJob,
  jobDescription,
  newResume,
  resumes as allResumes,
  savedJob,
} from "./new-match-samples";

const CREATE_MS = 900;
const NOT_BUILT = "#tela-ainda-sem-prototipo";
const FIX_TEXT = "#corrigir-o-texto";

type ResumeCase = {
  label: string;
  resumes: ResumeOption[];
  unconfirmedCount?: number;
  obstacle?: Obstacle;
  obstacleHref?: string;
  fromJob?: boolean;
};

const resumeCases: ResumeCase[] = [
  { label: "Vários", resumes: allResumes, unconfirmedCount: 1 },
  { label: "Um só", resumes: allResumes.slice(0, 1) },
  {
    label: "Vindo da página da vaga",
    resumes: allResumes.slice(0, 3),
    fromJob: true,
  },
  {
    label: "Nenhum enviado",
    resumes: [],
    obstacle: "none-sent",
    obstacleHref: "/prototipos/curriculos/novo",
  },
  {
    label: "Falta conferir",
    resumes: [],
    obstacle: "to-review",
    obstacleHref: "/prototipos/curriculos/revisao",
  },
  {
    label: "Leitura em andamento",
    resumes: [],
    obstacle: "importing",
    obstacleHref: "/prototipos/curriculos/novo",
  },
];

const textCases = [
  { label: "Vazio", text: "" },
  { label: "Vaga de exemplo", text: jobDescription },
  { label: "Curto demais", text: "Analista de Dados Júnior. Requisitos: Excel e SQL." },
  { label: "Perto do limite", text: descriptionWith(14_600) },
  { label: "Acima do limite", text: descriptionWith(15_420) },
];

const answers: { label: string; error: () => Error | null }[] = [
  { label: "Aceita", error: () => null },
  {
    label: "Já há uma leitura ou análise",
    error: () =>
      new ApiError(
        409,
        "execution_in_progress",
        "Já há uma leitura ou análise em andamento. Espere ela terminar e tente de novo.",
      ),
  },
  { label: "Sem conexão", error: () => new NetworkError() },
];

type View =
  | { name: "form"; description: string; isContinuing: boolean }
  | { name: "review"; description: string | null }
  | { name: "progress"; timelineIndex: number | null };

type Choice<Option> = { title: string; options: Option[]; current: Option | null };

function Choices<Option extends { label: string }>({
  title,
  options,
  current,
  onChoose,
}: Choice<Option> & { onChoose: (option: Option) => void }) {
  return (
    <>
      <h2 className="mt-4 font-sans text-sm leading-5 font-semibold">{title}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => (
          <Button
            key={option.label}
            variant={option === current ? "default" : "outline"}
            aria-pressed={option === current}
            onClick={() => onChoose(option)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </>
  );
}

export function NewMatchPrototype() {
  const router = useRouter();
  const [view, setView] = useState<View>({ name: "form", description: "", isContinuing: false });
  const [round, setRound] = useState(0);
  const [resumeCase, setResumeCase] = useState(resumeCases[0]);
  const [textCase, setTextCase] = useState<(typeof textCases)[number] | null>(textCases[0]);
  const [answer, setAnswer] = useState(answers[0]);
  const [ending, setEnding] = useState(endings[0]);
  const [moment, setMoment] = useState<Moment>(moments[0]);
  const [execution, setExecution] = useState<Execution | null>(null);
  const [connection, setConnection] = useState<StreamConnection>("live");
  const [sentDescription, setSentDescription] = useState(jobDescription);
  const [sentResume, setSentResume] = useState(allResumes[0]);

  const timelineIndex = view.name === "progress" ? view.timelineIndex : null;

  function open(next: View) {
    setView(next);
    setRound((current) => current + 1);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function showMoment(next: Moment, index: number | null) {
    setMoment(next);
    setExecution(simulateMatch(next));
    setView({ name: "progress", timelineIndex: index });
  }

  function start() {
    setConnection("live");
    showMoment(ending.timeline[0][0], 0);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  useEffect(() => {
    if (timelineIndex === null) return;
    const timer = window.setTimeout(() => {
      const next = ending.timeline.at(timelineIndex + 1);
      if (next && timelineIndex + 1 < ending.timeline.length) {
        showMoment(next[0], timelineIndex + 1);
      } else {
        showMoment(ending.last, null);
      }
    }, ending.timeline[timelineIndex][1]);
    return () => window.clearTimeout(timer);
  }, [timelineIndex, ending]);

  function openForm(description: string, isContinuing = false) {
    open({ name: "form", description, isContinuing });
  }

  function handleLink(event: MouseEvent) {
    const link = (event.target as Element).closest("a");
    if (link?.hash !== NOT_BUILT && link?.hash !== FIX_TEXT) return;
    event.preventDefault();
    if (link.hash === FIX_TEXT) openForm(sentDescription);
    else toast("Esta tela ainda não tem protótipo.");
  }

  const resumes =
    view.name === "form" && view.isContinuing
      ? [newResume, ...resumeCase.resumes]
      : resumeCase.resumes;
  const back = resumeCase.fromJob
    ? { href: NOT_BUILT, label: "Voltar para a vaga" }
    : { href: "/painel", label: "Painel" };
  const isFirstStepDone = moment.steps[0] === "succeeded";

  function screen() {
    if (view.name === "progress" && execution) {
      return (
        <MatchProgressPage
          resumeTitle={sentResume.title}
          found={isFirstStepDone || resumeCase.fromJob ? foundJob : null}
          execution={execution}
          connection={connection}
          onReconnect={() => setConnection("live")}
          onRetry={start}
          onSeeResult={() => router.push("/prototipos/analises/resultado")}
          hrefs={{ jobs: NOT_BUILT, fixText: FIX_TEXT }}
        />
      );
    }
    if (view.name === "review") {
      return (
        <div className="mx-auto max-w-3xl">
          <h1 className="text-3xl leading-10 font-extrabold">Confira seus dados</h1>
          <p className="mt-4 rounded-2xl border border-dashed border-input p-5 leading-6">
            No lugar deste bloco ficam o envio e a revisão do currículo, que você já aprovou. A
            mudança proposta é a barra abaixo, que aparece depois de confirmar os dados.
          </p>
          <ConfirmedResumeBar
            hasDraft={view.description !== null}
            onContinue={() =>
              view.description === null ? openForm("") : openForm(view.description, true)
            }
          />
        </div>
      );
    }
    if (resumeCase.obstacle) {
      return (
        <div className="mx-auto max-w-2xl">
          <BackLink {...back} />
          <h1 className="sr-only">Nova análise</h1>
          <ResumeObstacle
            obstacle={resumeCase.obstacle}
            href={resumeCase.obstacleHref ?? NOT_BUILT}
          />
        </div>
      );
    }
    return (
      <NewMatchPage
        key={round}
        resumes={resumes}
        unconfirmedCount={resumeCase.unconfirmedCount ?? 0}
        initialDescription={view.name === "form" ? view.description : ""}
        isContinuing={view.name === "form" && view.isContinuing}
        savedJob={resumeCase.fromJob ? savedJob : undefined}
        analyze={async ({ resumeId, description }) => {
          await new Promise((resolve) => setTimeout(resolve, CREATE_MS));
          const error = answer.error();
          if (error) throw error;
          setSentDescription(description);
          setSentResume(resumes.find(({ id }) => id === resumeId) ?? allResumes[0]);
          start();
        }}
        onSendAnother={(description) => open({ name: "review", description })}
        back={back}
        resumesHref={NOT_BUILT}
      />
    );
  }

  return (
    <div onClickCapture={handleLink}>
      <details className="group mx-auto mb-8 max-w-2xl rounded-2xl bg-muted">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-5 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
          Controles do protótipo
          <ChevronDown aria-hidden="true" className="size-5 group-open:rotate-180" />
        </summary>
        <div className="px-5 pb-5">
          <p className="text-sm leading-5 text-muted-foreground">
            Estes controles não fazem parte da tela. Nada é gravado.
          </p>
          <Choices
            title="Currículos"
            options={resumeCases}
            current={view.name === "form" ? resumeCase : null}
            onChoose={(option) => {
              setResumeCase(option);
              openForm(textCase?.text ?? "");
            }}
          />
          <Choices
            title="Texto da vaga"
            options={textCases}
            current={view.name === "form" ? textCase : null}
            onChoose={(option) => {
              setTextCase(option);
              openForm(option.text);
            }}
          />
          <Choices
            title="Ao clicar em Analisar vaga"
            options={answers}
            current={answer}
            onChoose={setAnswer}
          />
          <Choices
            title="Como a análise termina"
            options={endings}
            current={ending}
            onChoose={setEnding}
          />
          <Choices
            title="Ir direto para um momento do acompanhamento"
            options={moments}
            current={view.name === "progress" ? moment : null}
            onChoose={(option) => {
              setConnection("live");
              showMoment(option, null);
            }}
          />
          <Button
            variant="outline"
            className="mt-2"
            onClick={() => {
              showMoment(moments[2], null);
              setConnection("lost");
            }}
          >
            Conexão perdida
          </Button>
          <h2 className="mt-4 font-sans text-sm leading-5 font-semibold">
            Depois de confirmar o currículo
          </h2>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => open({ name: "review", description: null })}>
              Sem análise começada
            </Button>
            <Button
              variant="outline"
              onClick={() => open({ name: "review", description: jobDescription })}
            >
              Com texto guardado
            </Button>
          </div>
        </div>
      </details>

      {screen()}
    </div>
  );
}
