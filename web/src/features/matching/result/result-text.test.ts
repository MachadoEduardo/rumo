import { describe, expect, it } from "vitest";

import type { MatchItem } from "../match-result";
import {
  formatMonths,
  groupItems,
  missingRequiredText,
  pointsText,
  scoreBand,
  timeText,
} from "./result-text";

function gap(text: string, changes: Partial<MatchItem>) {
  return { text, type: "required", classification: "partial", points: 7, ...changes } as MatchItem;
}

const items = [
  gap("Inglês", { type: "preferred", points: 3 }),
  gap("Excel", {}),
  gap("1 ano como analista", {
    classification: "missing",
    points: 13,
    min_experience_months: 12,
    experience_months: 0,
  }),
  gap("Python", { type: "preferred", classification: "missing", points: 7 }),
  gap("SQL", { classification: "meets", points: 0 }),
];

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
    "1 ano como analista",
    "Excel",
    "Python",
    "Inglês",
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
  expect(timeText(items[2])).toBe("A vaga pede 1 ano e nenhuma experiência do currículo conta.");
});
