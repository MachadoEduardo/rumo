import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { resumeQueryKey } from "@/features/resumes/api";
import { resumeWithoutWarnings } from "@/features/resumes/resume-samples.test-data";
import { forgetReview, keepReview } from "@/features/resumes/review/kept-reviews";
import { createDraft, removeItem } from "@/features/resumes/review/review-draft";

import {
  type AtsResume,
  atsResumeQueryKey,
  type FormattingIssue,
  formattingIssuesQueryKey,
} from "./api";
import { AtsScreen } from "./ats-screen";

const preview: AtsResume = { name: "Ana Souza", contact: [], sections: [], missing_contact: [] };

type Answers = { missing?: AtsResume["missing_contact"]; issues?: FormattingIssue[] };

function openPreview({ missing = [], issues }: Answers = {}): string {
  const client = new QueryClient();
  client.setQueryData(atsResumeQueryKey("resume-1"), { ...preview, missing_contact: missing });
  client.setQueryData(resumeQueryKey("resume-1"), { title: "curriculo-ana" });
  if (issues) client.setQueryData(formattingIssuesQueryKey("resume-1"), issues);
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(AtsScreen, { resumeId: "resume-1", analyzeJobButton: null }),
    ),
  );
}

function leaveUnsavedReview(resumeId: string) {
  const savedDraft = createDraft(resumeWithoutWarnings);
  const draft = removeItem(savedDraft, "experiences", "experiences-0");
  keepReview(resumeId, { draft, savedDraft, addedItems: 0 });
}

afterEach(() => {
  forgetReview("resume-1");
  forgetReview("resume-2");
});

describe("opening the preview after leaving a review", () => {
  it("tells about the edits that were not saved, with the way back to them", () => {
    leaveUnsavedReview("resume-1");
    const screen = openPreview();

    expect(screen).toContain("Há alterações que você ainda não salvou.");
    expect(screen).toContain('href="/curriculos/resume-1?volta=%2Fats"');
  });

  it("does not mix it with the review of another resume", () => {
    leaveUnsavedReview("resume-2");

    expect(openPreview()).not.toContain("Há alterações que você ainda não salvou.");
  });
});

describe("formatting notice of the preview", () => {
  it("tells what was found in the uploaded file", () => {
    const screen = openPreview({ issues: ["tables", "columns"] });

    expect(screen).toContain("O arquivo que você enviou tem tabelas e colunas.");
    expect(screen).toContain("1 aviso antes de baixar");
  });

  it("is counted together with the missing contact", () => {
    const screen = openPreview({ missing: ["phone"], issues: ["tables"] });

    expect(screen).toContain("Falta seu telefone.");
    expect(screen).toContain("O arquivo que você enviou tem tabelas.");
    expect(screen).toContain("2 avisos antes de baixar");
  });

  it("says nothing when nothing was found", () => {
    const screen = openPreview({ issues: [] });

    expect(screen).toContain("Ana Souza");
    expect(screen).not.toContain("antes de baixar");
    expect(screen).not.toContain("O arquivo que você enviou");
  });

  it("does not hold the preview while there is no answer", () => {
    const screen = openPreview({});

    expect(screen).toContain("Ana Souza");
    expect(screen).not.toContain("antes de baixar");
  });
});
