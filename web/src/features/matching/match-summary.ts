import type { ScoreBand } from "@/shared/components/diagnosis/score-ring";

import { bandNames } from "./result/result-text";

export type MatchStatus = "analyzing" | "failed" | "done";

/** Null score in a finished analysis: the job has no requirement the resume can answer. */
export type MatchOutcome = {
  status: MatchStatus;
  score: number | null;
  band: ScoreBand | null;
};

export type MatchSummary = MatchOutcome & {
  id: string;
  job: { title: string | null; company: string | null };
  resume_title: string;
  created_at: string;
};

export type JobSummary = {
  id: string;
  title: string | null;
  company: string | null;
  created_at: string;
  match_count: number;
  /** The running analysis, or the latest finished one, or the latest one. Null without analyses. */
  latest_match: MatchOutcome | null;
};

export type JobDetail = Omit<JobSummary, "match_count" | "latest_match"> & {
  description: string;
  matches: MatchSummary[];
};

export type JobNames = Pick<JobDetail, "title" | "company">;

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
