import { describe, expect, it } from "vitest";

import type { MatchItem } from "../match-result";
import { evaluationCases } from "../prototype/evaluation-cases";
import { toResult } from "../prototype/scoring";
import {
  formatMonths,
  groupItems,
  missingRequiredText,
  pointsText,
  scoreBand,
  timeText,
} from "./result-text";

const { items } = toResult(evaluationCases["dados-junior"]);

it.each([
  [49, "Aderência baixa"],
  [50, "Aderência média"],
  [74, "Aderência média"],
  [75, "Boa aderência"],
])("names the band of %i", (score, band) => {
  expect(scoreBand(score)).toBe(band);
});

it("puts required gaps first and the heavier ones on top", () => {
  expect(groupItems(items).gaps.map(({ text }) => text)).toEqual([
    "1 ano como analista de dados ou função parecida",
    "Excel avançado",
    "Estatística",
    "Inglês intermediário",
    "Python para análise de dados",
  ]);
});

describe("missing required requirements", () => {
  const missing = { type: "required", classification: "missing", is_removed: false } as MatchItem;

  it("ignores what is partial, preferred or removed", () => {
    expect(missingRequiredText(items)).toBe("Falta 1 requisito obrigatório");
    expect(missingRequiredText([{ ...missing, is_removed: true }])).toBeNull();
  });

  it("agrees in the plural", () => {
    expect(missingRequiredText([missing, missing])).toBe("Faltam 2 requisitos obrigatórios");
  });
});

it("writes points and time", () => {
  expect(pointsText(13.3)).toBe("ainda vale 13 pontos");
  expect(pointsText(1.2)).toBe("ainda vale 1 ponto");
  expect(pointsText(0.4)).toBe("ainda vale menos de 1 ponto");
  expect(formatMonths(21)).toBe("1 ano e 9 meses");
  expect(formatMonths(24)).toBe("2 anos");
  expect(timeText(items[0])).toBe("A vaga pede 1 ano e nenhuma experiência do currículo conta.");
});
