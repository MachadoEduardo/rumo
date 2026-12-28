import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { executionQueryKey, type ExecutionStatus } from "@/shared/executions/api";
import { NetworkError } from "@/shared/lib/api-client";

import { type ResumeDetail, resumeQueryKey } from "./api";
import { resumeWithoutWarnings } from "./resume-samples.test-data";
import { ResumePage } from "./resume-page";
import { forgetReview, keepReview } from "./review/kept-reviews";
import { createDraft, removeItem } from "./review/review-draft";
import { forgetSentResume, rememberSentResume } from "./sent-resume";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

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

function openPage(resume: ResumeDetail, returnPath: string | null = null): string {
  const client = new QueryClient();
  client.setQueryData(resumeQueryKey(resume.id), resume);
  return renderToString(
    createElement(
      QueryClientProvider,
      { client },
      createElement(ResumePage, { resumeId: resume.id, returnPath, confirmedBar: null }),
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

const confirmed: ResumeDetail = {
  ...alreadyRead,
  status: "confirmed",
  confirmed_content: resumeWithoutWarnings,
  confirmed_at: "2026-12-16T13:00:00Z",
};

describe("the shortcut to the ATS preview", () => {
  it("opens the preview of the confirmed resume", () => {
    expect(openPage(confirmed)).toMatch(
      /href="\/ats\/resume-1"[^>]*>(?:(?!<\/a>).)*Baixar em formato ATS<\/a>/,
    );
  });

  it("is not there before the data is confirmed", () => {
    expect(openPage(alreadyRead)).not.toContain("Baixar em formato ATS");
  });
});

describe("the back link", () => {
  it("is the list of resumes, unless the person came from another section", () => {
    expect(openPage(alreadyRead)).toContain('href="/curriculos"');
    expect(openPage(alreadyRead, "/ats")).toContain('href="/ats"');
  });

  it("leads to the resume in that section when it is confirmed", () => {
    expect(openPage(confirmed, "/ats")).toMatch(
      /href="\/ats\/resume-1"[^>]*>(?:(?!<\/a>).)*Voltar<\/a>/,
    );
  });

  it("goes along to another upload when the file has no text", () => {
    const failed: ResumeDetail = {
      ...alreadyRead,
      status: "import_failed",
      extraction: null,
      execution: { ...alreadyRead.execution!, status: "failed", error_code: "resume_no_text" },
    };
    expect(openPage(failed, "/ats")).toContain('href="/curriculos/novo?volta=%2Fats"');
  });
});

describe("when the server cannot be reached", () => {
  function openWithFailedRefresh(status: ExecutionStatus): string {
    const execution = { ...alreadyRead.execution!, status };
    const resume: ResumeDetail = {
      ...alreadyRead,
      status: status === "failed" ? "import_failed" : "importing",
      extraction: null,
      execution,
    };
    const client = new QueryClient();
    client.setQueryData(resumeQueryKey(resume.id), resume);
    client.setQueryData(executionQueryKey(execution.id), execution);
    client
      .getQueryCache()
      .find({ queryKey: executionQueryKey(execution.id) })!
      .setState({ status: "error", error: new NetworkError() });
    return renderToString(
      createElement(
        QueryClientProvider,
        { client },
        createElement(ResumePage, { resumeId: resume.id, returnPath: null, confirmedBar: null }),
      ),
    );
  }

  it("says it is reconnecting while there is progress to follow", () => {
    expect(openWithFailedRefresh("running")).toContain("Reconectando...");
  });

  it("says nothing when the import is already over", () => {
    expect(openWithFailedRefresh("failed")).not.toContain("Reconectando...");
  });
});
