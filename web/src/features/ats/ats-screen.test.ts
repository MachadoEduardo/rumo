import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { resumeQueryKey } from "@/features/resumes/api";
import { resumeWithoutWarnings } from "@/features/resumes/resume-samples.test-data";
import { forgetReview, keepReview } from "@/features/resumes/review/kept-reviews";
import { createDraft, removeItem } from "@/features/resumes/review/review-draft";

import { atsResumeQueryKey, type AtsResume } from "./api";
import { AtsScreen } from "./ats-screen";

const preview: AtsResume = { name: "Ana Souza", contact: [], sections: [], missing_contact: [] };

function openPreview(): string {
  const client = new QueryClient();
  client.setQueryData(atsResumeQueryKey("resume-1"), preview);
  client.setQueryData(resumeQueryKey("resume-1"), { title: "curriculo-ana" });
  return renderToString(
    createElement(
      QueryClientProvider,
      { client },
      createElement(AtsScreen, { resumeId: "resume-1" }),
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
