import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { MatchResult } from "../match-result";
import { ResultPage } from "./result-page";

const result: MatchResult = {
  id: "match-1",
  job: { title: "Desenvolvedora Backend", company: "Loja Exemplo" },
  resume_id: "resume-1",
  resume_title: "curriculo-ana",
  created_at: "2026-12-16T13:00:00Z",
  score: null,
  band: null,
  previous_score: null,
  score_parts: {
    required: { weight: 0, earned: 0, total: 0 },
    preferred: { weight: 0, earned: 0, total: 0 },
  },
  has_resume_changed: false,
  newer_match_id: null,
  items: [],
};

describe("the result of an analysis", () => {
  it("leads to the ATS preview of the resume that was compared", () => {
    const page = renderToStaticMarkup(
      createElement(ResultPage, {
        result,
        onAnswer: async () => result,
        onCorrect: async () => result,
        onAnalyzeAgain: () => {},
        isAnalyzingAgain: false,
        focusTitle: false,
      }),
    );

    expect(page).toMatch(
      /<a [^>]*href="\/ats\/resume-1"[^>]*>Baixar currículo em formato ATS<\/a>/,
    );
  });
});
