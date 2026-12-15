"use client";

import { useState } from "react";

import { NetworkError } from "@/shared/lib/api-client";
import { Button } from "@/shared/ui/button";

import { ReviewPreview } from "../components/review-preview";
import type { ResumeContent } from "../resume-content";
import { ReviewPage } from "../review/review-page";
import { almostEmptyResume, resumeWithoutWarnings, resumeWithWarnings } from "./review-samples";

const SAVE_MS = 1000;

const scenarios = [
  { label: "Com 3 avisos", content: resumeWithWarnings, isConfirmed: false },
  { label: "Sem avisos", content: resumeWithoutWarnings, isConfirmed: false },
  { label: "Quase vazio", content: almostEmptyResume, isConfirmed: false },
  { label: "Já confirmado", content: resumeWithoutWarnings, isConfirmed: true },
  { label: "Carregando", content: null, isConfirmed: false },
];

const answers = [
  { label: "Salva", fails: false },
  { label: "Sem conexão", fails: true },
];

export function ReviewPrototype() {
  const [scenario, setScenario] = useState(scenarios[0]);
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState(answers[0]);

  async function simulateSave(content: ResumeContent) {
    await new Promise((resolve) => setTimeout(resolve, SAVE_MS));
    if (answer.fails) throw new NetworkError();
    return content;
  }

  return (
    <>
      {scenario.content ? (
        <ReviewPage
          key={round}
          title="curriculo-marina-duarte"
          content={scenario.content}
          isConfirmed={scenario.isConfirmed}
          save={simulateSave}
          backHref="/prototipos/curriculos/revisao"
        />
      ) : (
        <div className="mx-auto max-w-3xl">
          <p role="status" className="sr-only">
            Carregando o currículo
          </p>
          <ReviewPreview isReading />
        </div>
      )}

      <aside
        aria-labelledby="prototype-title"
        className="mx-auto mt-16 max-w-3xl rounded-2xl bg-muted p-5"
      >
        <h2 id="prototype-title" className="text-lg leading-6 font-bold">
          Controles do protótipo
        </h2>
        <p className="mt-1 text-sm leading-5 text-muted-foreground">
          Servem para testar e não fazem parte da tela. Nada é gravado.
        </p>

        <h3 className="mt-5 font-sans text-sm leading-5 font-semibold">Currículo</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {scenarios.map((option) => (
            <Button
              key={option.label}
              variant={option === scenario ? "default" : "outline"}
              aria-pressed={option === scenario}
              onClick={() => {
                setScenario(option);
                setRound(round + 1);
                window.scrollTo({ top: 0 });
              }}
            >
              {option.label}
            </Button>
          ))}
        </div>

        <h3 className="mt-5 font-sans text-sm leading-5 font-semibold">Ao confirmar</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {answers.map((option) => (
            <Button
              key={option.label}
              variant={option === answer ? "default" : "outline"}
              aria-pressed={option === answer}
              onClick={() => setAnswer(option)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </aside>
    </>
  );
}
