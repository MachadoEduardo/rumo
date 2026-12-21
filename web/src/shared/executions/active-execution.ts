import { isApiError } from "@/shared/lib/api-client";

const pages: Record<string, string> = {
  "resume.import": "/curriculos",
  "match.analyze": "/analises",
};

/** Where to follow what is keeping a new execution from starting. */
export function activeExecutionHref(error: unknown): string | null {
  if (!isApiError(error) || !error.activeExecution) return null;
  const { flow_type, subject_id } = error.activeExecution;
  const page = pages[flow_type];
  return page ? `${page}/${encodeURIComponent(subject_id)}` : null;
}
