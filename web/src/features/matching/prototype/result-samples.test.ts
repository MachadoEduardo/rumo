import { expect, it } from "vitest";

import { evaluationCases } from "./evaluation-cases";
import * as samples from "./result-samples";
import { toResult } from "./scoring";

it.each([
  ["tech-junior", 81],
  ["dados-junior", 63],
  ["tech-pleno", 72],
  ["dados-pleno", 76],
  ["tech-senior", 86],
  ["dados-senior", 71],
  ["low", 26],
] as const)("scores %s as %i", (name, score) => {
  expect(toResult(evaluationCases[name]).score).toBe(score);
});

it("scores the new analysis, the job without gaps and the job without a score", () => {
  expect(toResult(samples.newAnalysis)).toMatchObject({ previous_score: 63, score: 73 });
  expect(toResult(samples.allMet).score).toBe(100);
  expect(toResult(samples.withoutScore).score).toBeNull();
});

it("has evidence only where the classification allows", () => {
  for (const { items } of Object.values(evaluationCases)) {
    for (const { classification, evidence } of items) {
      expect(evidence.length > 0).toBe(classification === "meets" || classification === "partial");
    }
  }
});

it("gives each gap the points that are missing from the score", () => {
  const { items } = toResult(evaluationCases["dados-junior"]);
  const missing = items.reduce((sum, { points }) => sum + points, 0);
  expect(missing).toBeCloseTo(100 - (100 * 4.75) / 7.5);
});
