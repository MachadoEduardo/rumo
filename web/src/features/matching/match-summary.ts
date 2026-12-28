import type { JobDetail as Job, MatchOutcome, MatchSummary } from "@/shared/api";

import { bandNames } from "./result/result-text";

export type { Job, MatchOutcome, MatchSummary };
export type { JobSummary, MatchStatus } from "@/shared/api";

/** The job with its analyses, which the API answers apart. */
export type JobDetail = Job & { matches: MatchSummary[] };

export type JobNames = Pick<Job, "title" | "company">;

/** Without a title, a running analysis may still find it. */
export function jobTitle(title: string | null, isAnalyzing: boolean): string {
  return title ?? (isAnalyzing ? "Análise da vaga" : "Vaga sem cargo informado");
}

export function outcomeText(outcome: MatchOutcome | null): string {
  if (!outcome) return "Sem análise";
  if (outcome.status === "analyzing") return "Análise em andamento";
  if (outcome.status === "failed") return "A análise não terminou";
  return outcome.band ? bandNames[outcome.band] : "Sem nota";
}

export function deletionText(matchCount: number): string {
  if (matchCount === 0) return "O texto da vaga será apagado. Não dá para desfazer.";
  const matches = matchCount === 1 ? "a análise dela" : `as ${matchCount} análises dela`;
  return `O texto da vaga e ${matches} serão apagados. Não dá para desfazer.`;
}
