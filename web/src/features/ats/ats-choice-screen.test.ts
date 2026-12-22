import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { resumeListQueryKey, type ResumeSummary } from "@/features/resumes/api";

import { AtsChoiceScreen } from "./ats-choice-screen";

const waiting: ResumeSummary = {
  id: "resume-1",
  title: "curriculo-ana",
  file_type: "pdf",
  created_at: "2026-12-15T13:00:00Z",
  status: "ready_for_review",
  confirmed_at: null,
  match_count: 0,
};

function openWithKeptList(resumes: ResumeSummary[]): string {
  const client = new QueryClient();
  client.setQueryData(resumeListQueryKey, resumes);
  return renderToString(
    createElement(QueryClientProvider, { client }, createElement(AtsChoiceScreen)),
  );
}

describe("opening the choice with a list kept from before", () => {
  it("waits for a new answer before saying that none is confirmed", () => {
    const screen = openWithKeptList([waiting]);

    expect(screen).toContain("Carregando seus currículos");
    expect(screen).not.toContain("Falta conferir seu currículo");
  });

  it("shows the confirmed ones at once, even with a single one", () => {
    const confirmed: ResumeSummary = {
      ...waiting,
      status: "confirmed",
      confirmed_at: "2026-12-16T13:00:00Z",
    };
    const screen = openWithKeptList([confirmed]);

    expect(screen).toContain('href="/ats/resume-1"');
    expect(screen).not.toContain("Carregando seus currículos");
  });
});
