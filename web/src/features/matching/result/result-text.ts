import type {
  GapAnswer,
  ItemUncertainty,
  MatchItem,
  MatchResult,
  RequirementUncertainty,
} from "../match-result";

export function countOf(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function scoreBand(score: number): string {
  if (score >= 75) return "Boa aderência";
  return score >= 50 ? "Aderência média" : "Aderência baixa";
}

export const requirementTypes = { required: "Obrigatório", preferred: "Diferencial" } as const;

export const gapAnswers: { value: GapAnswer; label: string; effect: string }[] = [
  {
    value: "has_not_listed",
    label: "Tenho, mas não está no currículo",
    effect: "Inclua no currículo para a próxima análise encontrar.",
  },
  {
    value: "does_not_have",
    label: "Não tenho",
    effect: "Este requisito continua contando na nota.",
  },
  {
    value: "is_in_resume",
    label: "Está no currículo",
    effect:
      "A análise pode ter errado. A nota não muda, mas você pode deixar esse trecho mais claro e analisar de novo.",
  },
];

/** Required first, then what weighs most in the score. The order of the job breaks ties. */
export function sortGaps(items: MatchItem[]): MatchItem[] {
  return items.toSorted(
    (a, b) =>
      Number(a.type === "preferred") - Number(b.type === "preferred") || b.points - a.points,
  );
}

export function isGap({ classification }: MatchItem): boolean {
  return classification === "missing" || classification === "partial";
}

export function groupItems(items: MatchItem[]) {
  const active = items.filter(({ is_removed }) => !is_removed);
  return {
    gaps: sortGaps(active.filter(isGap)),
    met: active.filter(({ classification }) => classification === "meets"),
    notAssessable: active.filter(({ classification }) => classification === "not_assessable"),
    removed: items.filter(({ is_removed }) => is_removed),
  };
}

export function missingRequiredText(items: MatchItem[]): string | null {
  const count = items.filter(
    ({ is_removed, type, classification }) =>
      !is_removed && type === "required" && classification === "missing",
  ).length;
  if (count === 0) return null;
  return count === 1 ? "Falta 1 requisito obrigatório" : `Faltam ${count} requisitos obrigatórios`;
}

export function pointsText(points: number): string {
  const rounded = Math.round(points);
  if (rounded < 1) return "ainda vale menos de 1 ponto";
  return `ainda vale ${countOf(rounded, "ponto", "pontos")}`;
}

export function formatMonths(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years > 0 && countOf(years, "ano", "anos"), rest > 0 && countOf(rest, "mês", "meses")]
    .filter(Boolean)
    .join(" e ");
}

/** With a minimum time the code decides, so the sum is the explanation. */
export function timeText(item: MatchItem): string | null {
  if (item.min_experience_months === null || item.experience_months === null) return null;
  const asked = `A vaga pede ${formatMonths(item.min_experience_months)}`;
  if (item.experience_months === 0) return `${asked} e nenhuma experiência do currículo conta.`;
  return `${asked} e o currículo soma ${formatMonths(item.experience_months)}.`;
}

const uncertaintyTexts: Record<RequirementUncertainty | ItemUncertainty, string> = {
  job_quote_not_found: "Não achamos na vaga o trecho que pede isto.",
  resume_evidence_not_found: "Não achamos no currículo o trecho que comprova isto.",
  inconsistent_classification: "A classificação e a evidência desta análise não combinam.",
};

export function uncertainTexts(item: MatchItem): string[] {
  return [item.requirement_uncertain_reason, item.uncertain_reason].flatMap((reason) =>
    reason ? [uncertaintyTexts[reason]] : [],
  );
}

export function scoreChangeText(before: MatchResult, after: MatchResult): string {
  if (after.score === null) return "A análise ficou sem nota.";
  if (before.score === null) return `A nota é ${after.score}.`;
  if (before.score === after.score) return `A nota continua ${after.score}.`;
  return `A nota foi de ${before.score} para ${after.score}.`;
}

const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

export function formatValue(value: number): string {
  return decimal.format(value);
}

const day = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "medium",
  timeZone: "America/Sao_Paulo",
});

export function formatDay(date: string): string {
  return day.format(new Date(date));
}

const moment = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export function formatMoment(date: string): string {
  return moment.format(new Date(date));
}
