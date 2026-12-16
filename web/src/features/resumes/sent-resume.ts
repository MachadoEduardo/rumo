let sentResumeId: string | null = null;

/** Tells the resume's page, before it opens, that the person has just sent this resume. */
export function rememberSentResume(resumeId: string): void {
  sentResumeId = resumeId;
}

export function wasJustSent(resumeId: string): boolean {
  return sentResumeId === resumeId;
}

/** Called once the page is open, so later visits are treated as any other. */
export function forgetSentResume(): void {
  sentResumeId = null;
}
