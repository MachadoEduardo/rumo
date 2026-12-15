import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";

import { Container } from "../components/container";
import { FlightRoute } from "../components/differentiators/flight-route";
import {
  RepositoryLink,
  ScoreFormulaVisual,
  UncertainVisual,
} from "../components/differentiators/stop-visuals";

const stops = [
  {
    title: "A nota vem das evidências",
    description:
      "A IA aponta o trecho do currículo e classifica cada requisito. Depois, uma conta fixa soma tudo: atende vale 1, parcial vale metade e não atende vale zero, com um peso para cada tipo de requisito.",
    Visual: ScoreFormulaVisual,
  },
  {
    title: "Dúvida aparece como dúvida",
    description:
      "Quando o currículo não deixa claro se você atende a um requisito, o resultado vem marcado como incerto e explica o motivo.",
    Visual: UncertainVisual,
  },
  {
    title: "O código está no GitHub",
    description: "Dá para ler como o projeto foi construído, da fila de análises aos testes.",
    Visual: RepositoryLink,
  },
];

export function DifferentiatorsSection() {
  return (
    <section
      id="diferenciais"
      aria-labelledby="differentiators-title"
      className="scroll-mt-16 overflow-hidden py-16 md:py-24"
    >
      <Container>
        <div className="flex items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2
              id="differentiators-title"
              className="text-3xl leading-10 font-extrabold md:text-4xl md:leading-12"
            >
              Uma análise que você pode conferir
            </h2>
            <p className="mt-4 text-lg leading-7 text-pretty text-muted-foreground">
              A regra da nota é a mesma para todos, e o que ficou em dúvida aparece no resultado.
            </p>
          </div>
          <AnimatedDumo className="hidden w-24 shrink-0 sm:block lg:hidden" />
        </div>

        <FlightRoute>
          <div className="relative mt-12 lg:mt-8">
            <div
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-[7px] border-l-2 border-dashed border-brand-200 lg:top-28 lg:right-0 lg:bottom-auto lg:left-0 lg:border-t-2 lg:border-l-0"
            />
            <ol className="relative grid gap-10 lg:grid-cols-3 lg:gap-8 lg:pt-28">
              {stops.map(({ title, description, Visual }) => (
                <li key={title} className="relative pl-10 lg:pt-10 lg:pl-0">
                  <span
                    aria-hidden="true"
                    className="absolute top-1 left-0 size-4 rounded-full bg-primary ring-4 ring-background lg:top-[-7px]"
                  />
                  <h3 className="text-xl leading-7 font-bold">{title}</h3>
                  <p className="mt-2 leading-6 text-muted-foreground">{description}</p>
                  <div className="mt-4">
                    <Visual />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </FlightRoute>
      </Container>
    </section>
  );
}
