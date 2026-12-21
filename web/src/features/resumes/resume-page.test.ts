import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { type ResumeDetail, resumeQueryKey } from "./api";
import { resumeWithoutWarnings } from "./resume-samples.test-data";
import { ResumePage } from "./resume-page";
import { forgetReview, keepReview } from "./review/kept-reviews";
import { createDraft, removeItem } from "./review/review-draft";
import { forgetSentResume, rememberSentResume } from "./sent-resume";

const alreadyRead: ResumeDetail = {
  id: "resume-1",
  title: "curriculo-ana",
  file_type: "pdf",
  created_at: "2026-12-15T13:00:00Z",
  status: "ready_for_review",
  execution: {
    id: "execution-1",
    flow_type: "resume.import",
    status: "succeeded",
    attempt_number: 1,
    max_attempts: 3,
    next_attempt_at: null,
    error_code: null,
    created_at: "2026-12-15T13:00:00Z",
    steps: [],
  },
  extraction: resumeWithoutWarnings,
  confirmed_content: null,
  confirmed_at: null,
  match_count: 0,
};

function openPage(resume: ResumeDetail): string {
  const client = new QueryClient();
  client.setQueryData(resumeQueryKey(resume.id), resume);
  return renderToString(
    createElement(
      QueryClientProvider,
      { client },
      createElement(ResumePage, { resumeId: resume.id, confirmedBar: null }),
    ),
  );
}

afterEach(forgetSentResume);

describe("opening a resume whose import already finished", () => {
  it("keeps who has just sent it on the import until they ask for the review", () => {
    rememberSentResume(alreadyRead.id);
    const page = openPage(alreadyRead);
    expect(page).toContain("Pronto para você conferir");
    expect(page).toContain("Revisar dados");
    expect(page).not.toContain("Confira seus dados");
  });

  it("goes straight to the review for anyone else, even after sending another resume", () => {
    rememberSentResume("resume-2");
    const page = openPage(alreadyRead);
    expect(page).toContain("Confira seus dados");
    expect(page).not.toContain("Pronto para você conferir");
  });
});

describe("coming back to a review with unsaved edits", () => {
  it("shows the edits and says they are not saved, until they are forgotten", () => {
    const savedDraft = createDraft(resumeWithoutWarnings);
    const draft = removeItem(savedDraft, "experiences", "experiences-0");
    const removedRole = resumeWithoutWarnings.experiences[0].role;
    keepReview(alreadyRead.id, { draft, savedDraft, addedItems: 0 });

    const returning = openPage(alreadyRead);
    expect(returning).toContain("Há alterações que ainda não foram salvas.");
    expect(returning).not.toContain(removedRole);

    forgetReview(alreadyRead.id);
    const afterwards = openPage(alreadyRead);
    expect(afterwards).toContain("Nada é salvo até você confirmar.");
    expect(afterwards).toContain(removedRole);
  });
});
