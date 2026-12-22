import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { ContactField } from "./api";
import { AtsPage } from "./ats-page";

function openPage(missing_contact: ContactField[], hasUnsavedEdits: boolean): string {
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(AtsPage, {
        resumeId: "resume-1",
        resume: { name: "Ana Souza", contact: [], sections: [], missing_contact },
        resumeTitle: "curriculo-ana",
        editHref: "/curriculos/resume-1?volta=%2Fats",
        hasUnsavedEdits,
        formattingIssues: [],
        analyzeJobButton: null,
      }),
    ),
  );
}

describe("notices of the preview", () => {
  it("tells about edits that were not saved", () => {
    const page = openPage([], true);

    expect(page).toContain("Há alterações que você ainda não salvou.");
    expect(page).toContain("1 aviso antes de baixar");
  });

  it("counts every notice", () => {
    const page = openPage(["phone"], true);

    expect(page).toContain("Há alterações que você ainda não salvou.");
    expect(page).toContain("Falta seu telefone.");
    expect(page).toContain("2 avisos antes de baixar");
  });

  it("shows none when there is nothing to tell", () => {
    expect(openPage([], false)).not.toContain("antes de baixar");
  });
});
