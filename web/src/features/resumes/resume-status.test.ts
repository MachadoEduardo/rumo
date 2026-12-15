import { describe, expect, it } from "vitest";

import { resumeFileDetails, resumeStatusLabels } from "./resume-status";

describe("resume in the list", () => {
  it("says the file type and when it was sent", () => {
    const details = resumeFileDetails({ file_type: "docx", created_at: "2026-12-15T15:00:00Z" });
    expect(details).toBe("DOCX · enviado em 15 de dez. de 2026");
  });

  it("has a different text for each status", () => {
    const labels = Object.values(resumeStatusLabels);
    expect(new Set(labels).size).toBe(labels.length);
  });
});
