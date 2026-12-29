import Link from "next/link";

import { countOf } from "@/shared/lib/count-of";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { Button } from "@/shared/ui/button";

import type { MatchItem } from "../../match-result";

type NextStepProps = {
  gaps: MatchItem[];
  hasResumeChanged: boolean;
  resumeHref: string;
};

export function NextStep({ gaps, hasResumeChanged, resumeHref }: NextStepProps) {
  const toAdd = gaps.filter(({ gap_answer }) => gap_answer === "has_not_listed");
  const unanswered = gaps.filter(({ gap_answer }) => gap_answer === null).length;

  return (
    <section
      aria-labelledby="next-step-title"
      className="rounded-2xl bg-brand-50 p-4 sm:p-6 [&_p]:text-pretty"
    >
      {toAdd.length > 0 ? (
        <>
          <h2 id="next-step-title" className="text-xl leading-7 font-bold">
            Você tem {countOf(toAdd.length, "item que falta", "itens que faltam")} no currículo
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 leading-6 marker:text-brand-500">
            {toAdd.map(({ id, text }) => (
              <li key={id}>{text}</li>
            ))}
          </ul>
          {IS_DEMO_MODE ? (
            <p className="mt-3 leading-6">
              Em uma conta própria, o próximo passo seria escrever isso no currículo e analisar de
              novo. Na demonstração, a edição fica fechada.
            </p>
          ) : (
            <>
              <p className="mt-3 leading-6">
                {hasResumeChanged
                  ? "O currículo já mudou depois desta análise. Confira se estes itens entraram."
                  : "Escreva onde você usou isso e salve. Depois, volte aqui para analisar de novo."}
              </p>
              <Button
                asChild
                variant={hasResumeChanged ? "outline" : "default"}
                className="mt-4 w-full sm:w-auto"
              >
                <Link href={resumeHref}>Editar currículo</Link>
              </Button>
            </>
          )}
        </>
      ) : unanswered > 0 ? (
        <>
          <h2 id="next-step-title" className="text-xl leading-7 font-bold">
            Responda o que falta
          </h2>
          <p className="mt-2 leading-6">
            {unanswered === gaps.length
              ? "As respostas viram a lista do que incluir no currículo."
              : `${countOf(unanswered, "requisito ainda está", "requisitos ainda estão")} sem resposta.`}
          </p>
        </>
      ) : (
        <>
          <h2 id="next-step-title" className="text-xl leading-7 font-bold">
            Nada para incluir no currículo
          </h2>
          <p className="mt-2 leading-6">
            Pelas suas respostas, o currículo já mostra o que você tem para esta vaga.
          </p>
          {!IS_DEMO_MODE && (
            <Button asChild variant="outline" className="mt-4 w-full sm:w-auto">
              <Link href="/analises/nova">Analisar outra vaga</Link>
            </Button>
          )}
        </>
      )}
    </section>
  );
}
