import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { ResumeStatus, ResumeSummary } from "@/features/resumes/api";

import { AtsChoicePage } from "./ats-choice-page";

function resume(
  id: string,
  status: ResumeStatus,
  confirmed_at: string | null = null,
): ResumeSummary {
  return { id, title: id, file_type: "pdf", created_at: "", status, confirmed_at, match_count: 0 };
}

function markupOf(resumes: ResumeSummary[]): string {
  return renderToStaticMarkup(createElement(AtsChoicePage, { resumes }));
}

function linksOf(resumes: ResumeSummary[]): string[] {
  return [...markupOf(resumes).matchAll(/href="([^"]*)"/g)].map(([, href]) => href);
}

describe("AtsChoicePage", () => {
  it("links each confirmed resume to its preview, from the latest confirmation", () => {
    const links = linksOf([
      resume("old", "confirmed", "2026-01-01T12:00:00Z"),
      resume("waiting", "ready_for_review"),
      resume("new", "confirmed", "2026-02-01T12:00:00Z"),
    ]);

    expect(links).toEqual(["/ats/new", "/ats/old", "/curriculos/novo?volta=%2Fats"]);
  });

  it("asks for the choice even with a single one", () => {
    expect(linksOf([resume("only", "confirmed", "2026-01-01T12:00:00Z")])).toContain("/ats/only");
  });

  it.each([
    {
      resumes: [resume("a", "ready_for_review")],
      title: "Falta conferir seu currículo",
      text: "Confirme os dados que o Rumo leu. O arquivo em formato ATS é feito com eles.",
      action: "Revisar dados",
      href: "/curriculos/a?volta=%2Fats",
    },
    {
      resumes: [resume("a", "importing")],
      title: "Seu currículo ainda está sendo lido",
      text: "Quando a leitura terminar, confira os dados para baixar o arquivo.",
      action: "Acompanhar a leitura",
      href: "/curriculos/a?volta=%2Fats",
    },
    {
      resumes: [resume("a", "import_failed")],
      title: "A leitura do seu currículo não terminou",
      text: "Tente ler o arquivo de novo ou envie outro currículo.",
      action: "Ver currículos",
      href: "/curriculos",
    },
    {
      resumes: [],
      title: "Envie um currículo primeiro",
      text: "O arquivo em formato ATS é feito com os dados que você conferir.",
      action: "Enviar currículo",
      href: "/curriculos/novo?volta=%2Fats",
    },
  ])("without a confirmed one, shows: $title", ({ resumes, title, text, action, href }) => {
    const markup = markupOf(resumes);

    expect(markup).toContain(title);
    expect(markup).toContain(text);
    expect(markup).toContain(action);
    expect(linksOf(resumes)).toEqual([href]);
  });
});
