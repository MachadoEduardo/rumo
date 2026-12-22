import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { AtsResume } from "./api";
import { ResumeSheet } from "./components/resume-sheet";

const resume: AtsResume = {
  name: "Ana Souza",
  contact: ["Recife, PE", "ana.souza@example.com"],
  sections: [
    {
      title: "Projetos",
      entries: [
        {
          title: "Agenda <b>",
          subtitle: null,
          period: "2023",
          bullets: ["Aplicação web para marcar consultas."],
          paragraphs: ["Tecnologias: TypeScript"],
        },
      ],
    },
  ],
  missing_contact: ["phone"],
};

describe("ResumeSheet", () => {
  it("draws every text in the order of the file, one per line", () => {
    const markup = renderToStaticMarkup(createElement(ResumeSheet, { resume }));
    const lines = markup.split(/<[^>]*>/).filter(Boolean);

    expect(lines).toEqual([
      "Ana Souza",
      "Recife, PE | ana.souza@example.com",
      "Projetos",
      "Agenda &lt;b&gt; (2023)",
      "Aplicação web para marcar consultas.",
      "Tecnologias: TypeScript",
    ]);
  });
});
