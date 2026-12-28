import { describe, expect, it } from "vitest";

import { deletionText, jobTitle, outcomeText } from "./match-summary";

describe("jobTitle", () => {
  it.each([
    ["Analista de Dados", true, "Analista de Dados"],
    ["Analista de Dados", false, "Analista de Dados"],
    [null, true, "Análise da vaga"],
    [null, false, "Vaga sem cargo informado"],
  ])("names a job titled %s, analyzing: %s", (title, isAnalyzing, text) => {
    expect(jobTitle(title, isAnalyzing)).toBe(text);
  });
});

describe("outcomeText", () => {
  it.each([
    [null, "Sem análise"],
    [{ status: "analyzing", score: null, band: null }, "Análise em andamento"],
    [{ status: "failed", score: null, band: null }, "A análise não terminou"],
    [{ status: "done", score: null, band: null }, "Sem nota"],
    [{ status: "done", score: 60, band: "low" }, "Aderência baixa"],
    [{ status: "done", score: 60, band: "average" }, "Aderência média"],
    [{ status: "done", score: 60, band: "good" }, "Boa aderência"],
  ] as const)("describes %o", (outcome, text) => {
    expect(outcomeText(outcome)).toBe(text);
  });
});

describe("deletionText", () => {
  it("says how many analyses go away with the job", () => {
    expect(deletionText(0)).toBe("O texto da vaga será apagado. Não dá para desfazer.");
    expect(deletionText(1)).toContain("e a análise dela");
    expect(deletionText(3)).toContain("as 3 análises");
  });
});
