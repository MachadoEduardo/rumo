import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { resumeQueryKey } from "@/features/resumes/api";

import {
  type AtsResume,
  atsResumeQueryKey,
  type FormattingIssue,
  formattingIssuesQueryKey,
} from "./api";
import { AtsScreen } from "./ats-screen";

type Answers = { missing?: AtsResume["missing_contact"]; issues?: FormattingIssue[] };

function openPreview({ missing = [], issues }: Answers): string {
  const client = new QueryClient();
  client.setQueryData(atsResumeQueryKey("resume-1"), {
    name: "Ana Souza",
    contact: [],
    sections: [],
    missing_contact: missing,
  });
  client.setQueryData(resumeQueryKey("resume-1"), { title: "curriculo-ana" });
  if (issues) client.setQueryData(formattingIssuesQueryKey("resume-1"), issues);
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(AtsScreen, { resumeId: "resume-1" }),
    ),
  );
}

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
