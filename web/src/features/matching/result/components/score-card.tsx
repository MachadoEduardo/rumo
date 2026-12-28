import { ChevronDown, CircleHelp, CircleX } from "lucide-react";
import type { Ref } from "react";

import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import { ScoreRing } from "@/shared/components/diagnosis/score-ring";

import type { MatchItem, MatchResult, ScorePart } from "../../match-result";
import {
  bandNames,
  countOf,
  formatValue,
  groupItems,
  missingRequiredText,
  uncertainTexts,
} from "../result-text";

function countsText(items: MatchItem[]): string {
  const { met, gaps } = groupItems(items);
  const partial = gaps.filter(({ classification }) => classification === "partial").length;
  return [
    [met.length, "atendido", "atendidos"] as const,
    [partial, "parcial", "parciais"] as const,
    [gaps.length - partial, "ausente", "ausentes"] as const,
  ]
    .filter(([count]) => count > 0)
    .map(([count, singular, plural]) => countOf(count, singular, plural))
    .join(", ");
}

function PartRow({ label, part }: { label: string; part: Omit<ScorePart, "weight"> }) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <dt>{label}</dt>
      <dd className="tabular-nums">
        {formatValue(part.earned)} de {formatValue(part.total)}
      </dd>
    </div>
  );
}

function ScoreExplanation({ result, score }: { result: MatchResult; score: number }) {
  const { required, preferred } = result.score_parts;
  const total = {
    earned: required.earned + preferred.earned,
    total: required.total + preferred.total,
  };

  return (
    <details className="group mt-4 border-t border-border pt-1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg font-semibold text-brand-700 outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
        Como a nota é calculada
        <ChevronDown
          aria-hidden="true"
          className="size-5 transition-transform duration-200 group-open:rotate-180"
          strokeWidth={1.75}
        />
      </summary>
      <p className="mt-1 text-sm leading-5 text-pretty text-muted-foreground">
        Cada obrigatório pesa {formatValue(required.weight)} e cada diferencial pesa{" "}
        {formatValue(preferred.weight)}. O atendido soma o peso inteiro, o parcial soma metade e o
        ausente não soma.
      </p>
      <dl className="mt-3 divide-y divide-border text-sm leading-5">
        {required.total > 0 && <PartRow label="Obrigatórios" part={required} />}
        {preferred.total > 0 && <PartRow label="Diferenciais" part={preferred} />}
        <div className="font-semibold">
          <PartRow label={`Total (nota ${score})`} part={total} />
        </div>
      </dl>
    </details>
  );
}

type ScoreCardProps = { result: MatchResult; ref?: Ref<HTMLElement> };

export function ScoreCard({ result, ref }: ScoreCardProps) {
  const { score, band, previous_score, items } = result;
  const active = items.filter(({ is_removed }) => !is_removed);
  const uncertainCount = active.filter((item) => uncertainTexts(item).length > 0).length;
  const missingRequired = missingRequiredText(items);

  return (
    <section
      ref={ref}
      aria-label="Nota da análise"
      className="rounded-2xl border border-border bg-card p-4 sm:p-6"
    >
      {score === null || band === null ? (
        <div className="flex items-center gap-4 lg:flex-col lg:items-start">
          <AnimatedDumo state="uncertain" className="w-24 shrink-0" />
          <div>
            <h2 className="text-xl leading-7 font-bold">Sem nota</h2>
            <p className="mt-1 leading-6 text-pretty text-muted-foreground">
              {active.length === 0
                ? "Você removeu todos os requisitos. Restaure pelo menos um para ver a nota."
                : "Esta vaga não tem requisitos que o currículo permita avaliar."}
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4 [&_circle]:transition-[stroke-dasharray,stroke] [&_circle]:duration-250">
            <ScoreRing score={score} band={band} />
            <div className="min-w-0">
              <h2 className="text-xl leading-7 font-bold">{bandNames[band]}</h2>
              {previous_score !== null && (
                <p className="mt-1 leading-6">
                  Antes {previous_score}, <strong className="font-semibold">agora {score}</strong>
                </p>
              )}
              <p className="mt-1 text-sm leading-5 text-muted-foreground">{countsText(items)}</p>
            </div>
          </div>
          {missingRequired && (
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-danger-bg px-3 py-2 leading-5 font-semibold text-danger">
              <CircleX aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
              {missingRequired}
            </p>
          )}
          {uncertainCount > 0 && (
            <p className="mt-2 flex items-start gap-2 rounded-lg bg-warning-bg px-3 py-2 text-sm leading-5 font-medium text-warning">
              <CircleHelp aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
              {countOf(
                uncertainCount,
                "requisito que não conseguimos confirmar",
                "requisitos que não conseguimos confirmar",
              )}
            </p>
          )}
          <ScoreExplanation result={result} score={score} />
        </>
      )}
    </section>
  );
}
