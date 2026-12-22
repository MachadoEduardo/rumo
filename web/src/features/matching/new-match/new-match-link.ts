import type { JobDraft } from "./job-draft";

/** The way from a confirmed resume to the new analysis, with the job that was left waiting. */
export function newMatchLink(
  resumeId: string,
  draft: JobDraft | null,
): { href: string; label: string } {
  const query = new URLSearchParams({ curriculo: resumeId });
  if (draft?.jobId) query.set("vaga", draft.jobId);
  return {
    href: `/analises/nova?${query}`,
    label: draft ? "Continuar a análise" : "Analisar uma vaga",
  };
}
