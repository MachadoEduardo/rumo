import { describe, expect, it } from "vitest";

import type { ResumeStatus, ResumeSummary } from "@/features/resumes/api";

import { confirmedResumes, resumeObstacle } from "./resume-choice";

function resume(
  id: string,
  status: ResumeStatus,
  confirmed_at: string | null = null,
): ResumeSummary {
  return { id, title: id, file_type: "pdf", created_at: "", status, confirmed_at, match_count: 0 };
}

describe("confirmedResumes", () => {
  it("keeps only the confirmed ones, from the latest confirmation", () => {
    const resumes = [
      resume("old", "confirmed", "2026-01-01T00:00:00Z"),
      resume("waiting", "ready_for_review"),
      resume("new", "confirmed", "2026-02-01T00:00:00Z"),
    ];

    expect(confirmedResumes(resumes).map(({ id }) => id)).toEqual(["new", "old"]);
  });
});

describe("resumeObstacle", () => {
  it("follows the order of priority", () => {
    const failed = resume("failed", "import_failed");
    const importing = resume("importing", "importing");
    const waiting = resume("waiting", "ready_for_review");

    expect(resumeObstacle([failed, importing, waiting]).obstacle).toBe("to-review");
    expect(resumeObstacle([failed, importing]).obstacle).toBe("importing");
    expect(resumeObstacle([failed]).obstacle).toBe("import-failed");
    expect(resumeObstacle([]).obstacle).toBe("none-sent");
  });
});
