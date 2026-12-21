import type { ResumeSummary } from "@/features/resumes/api";

import type { ResumeObstacle, ResumeOption } from "./new-match";

/** From the latest confirmation to the oldest. */
export function confirmedResumes(resumes: ResumeSummary[]): ResumeOption[] {
  return resumes
    .flatMap(({ id, title, status, confirmed_at }) =>
      status === "confirmed" && confirmed_at ? [{ id, title, confirmed_at }] : [],
    )
    .sort((a, b) => Date.parse(b.confirmed_at) - Date.parse(a.confirmed_at));
}

/** For when none is confirmed. The first situation that applies wins. */
export function resumeObstacle(resumes: ResumeSummary[]): {
  obstacle: ResumeObstacle;
  href: string;
} {
  const toReview = resumes.find(({ status }) => status === "ready_for_review");
  if (toReview) return { obstacle: "to-review", href: `/curriculos/${toReview.id}` };
  const importing = resumes.find(({ status }) => status === "importing");
  if (importing) return { obstacle: "importing", href: `/curriculos/${importing.id}` };
  if (resumes.length > 0) return { obstacle: "import-failed", href: "/curriculos" };
  return { obstacle: "none-sent", href: "/curriculos/novo" };
}
