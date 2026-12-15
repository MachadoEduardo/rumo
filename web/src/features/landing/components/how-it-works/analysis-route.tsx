import { Check, Loader2 } from "lucide-react";

import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import { cn } from "@/shared/lib/utils";

type StageState = "done" | "current" | "waiting";

const stages: { label: string; state: StageState }[] = [
  { label: "Lendo o currículo", state: "done" },
  { label: "Analisando a vaga", state: "current" },
  { label: "Comparando os requisitos", state: "waiting" },
];

const markerStyles: Record<StageState, string> = {
  done: "bg-success text-white",
  current: "border-2 border-primary bg-brand-50 text-primary",
  waiting: "border-2 border-border bg-card",
};

export function AnalysisRoute() {
  return (
    <div className="mt-6 grid items-center gap-8 rounded-2xl border border-border bg-card p-5 md:p-8 lg:grid-cols-[1fr_1.4fr] lg:gap-12">
      <div>
        <h3 className="text-xl leading-7 font-bold">Você acompanha cada etapa da análise</h3>
        <p className="mt-1 leading-6 text-pretty text-muted-foreground">
          A tela mostra a etapa que está rodando e quanto cada uma levou. Se você sair da página, a
          análise continua e o andamento aparece quando você voltar.
        </p>
      </div>

      <ol aria-hidden="true" className="flex flex-col sm:flex-row">
        {stages.map(({ label, state }, index) => (
          <li
            key={label}
            className="relative flex min-h-16 flex-1 items-center gap-3 sm:min-h-0 sm:flex-col sm:pt-14 sm:text-center"
          >
            {index < stages.length - 1 && (
              <span className="absolute top-1/2 left-[15px] h-full border-l-2 border-dashed border-brand-200 sm:top-[71px] sm:left-1/2 sm:h-auto sm:w-full sm:border-t-2 sm:border-l-0" />
            )}
            <span
              className={cn(
                "relative flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-card",
                markerStyles[state],
              )}
            >
              {state === "done" && <Check className="size-4" strokeWidth={3} />}
              {state === "current" && (
                <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
              )}
            </span>
            <span className="text-sm leading-5 font-semibold">{label}</span>
            {state === "current" && (
              <AnimatedDumo
                state="processing"
                className="ml-auto w-14 min-w-0 sm:absolute sm:top-0 sm:ml-0 sm:w-16"
              />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
