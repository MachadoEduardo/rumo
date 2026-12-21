/** What waits in this tab for the person to come back to the form. */
export type JobDraft = {
  /** Another person may sign in on the same tab. */
  ownerId: string;
  description: string;
  /** The job was already saved, so there is no text to keep. */
  jobId?: string;
  /** Set by "Corrigir o texto", which comes back with the resume of the analysis. */
  resumeId?: string;
};

const KEY = "rumo.job-draft";

export function keepJobDraft(draft: JobDraft): void {
  window.sessionStorage.setItem(KEY, JSON.stringify(draft));
}

export function readJobDraft(ownerId: string): JobDraft | null {
  const kept = window.sessionStorage.getItem(KEY);
  if (!kept) return null;
  const draft = JSON.parse(kept) as JobDraft;
  return draft.ownerId === ownerId ? draft : null;
}

export function dropJobDraft(): void {
  window.sessionStorage.removeItem(KEY);
}
