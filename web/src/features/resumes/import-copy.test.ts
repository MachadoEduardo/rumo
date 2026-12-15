import { describe, expect, it } from "vitest";

import type { Execution } from "@/shared/executions/api";
import { errorMessage, stepLabel } from "@/shared/executions/execution-text";
import { announcement } from "@/shared/executions/execution-view";

import { resumeImportCopy } from "./import-copy";

const copy = resumeImportCopy("curriculo-ana");

const base: Execution = {
  id: "1",
  flow_type: "resume.import",
  status: "pending",
  attempt_number: 1,
  max_attempts: 3,
  next_attempt_at: null,
  error_code: null,
  created_at: "2026-12-15T10:00:00.000Z",
  steps: [],
};

describe("resumeImportCopy", () => {
  it("names the resume being read", () => {
    expect(copy.runningTitle).toBe("Lendo curriculo-ana");
  });

  it.each(["reading_document", "extracting_resume", "checking_extraction"])(
    "labels and explains the step %s",
    (key) => {
      expect(stepLabel(key, copy)).not.toBe(key);
      expect(copy.steps[key]?.description).toBeTruthy();
    },
  );

  it("explains the import errors and keeps the shared ones", () => {
    expect(errorMessage("resume_no_text", copy)).toContain("Não encontramos texto no arquivo.");
    expect(errorMessage("worker_lost", copy)).toBe("O processamento parou no meio do caminho.");
  });

  it("talks about a reading, not an analysis, to screen readers", () => {
    expect(announcement(base, copy)).toBe("A leitura está na fila.");
    expect(announcement({ ...base, status: "succeeded" }, copy)).toBe("Pronto para você conferir.");
    expect(announcement({ ...base, status: "failed", error_code: "resume_not_found" }, copy)).toBe(
      "A leitura não terminou. O currículo foi excluído antes de a leitura terminar.",
    );
  });
});
