import { describe, expect, it } from "vitest";

import { counterText, jobDescriptionProblem } from "./job-description";

describe("job description", () => {
  it("accepts from 200 to 15,000 characters, without the spaces at the ends", () => {
    expect(jobDescriptionProblem("a".repeat(200))).toBeNull();
    expect(jobDescriptionProblem(`  ${"a".repeat(15_000)}\n\n`)).toBeNull();
    expect(jobDescriptionProblem(`${"a".repeat(199)}   `)).toContain("curto demais");
    expect(jobDescriptionProblem("a".repeat(15_001))).toContain("15 mil");
    expect(jobDescriptionProblem("   ")).toBe("Cole a descrição da vaga.");
  });

  it("counts only near the limit", () => {
    expect(counterText("a".repeat(13_999))).toBeNull();
    expect(counterText("a".repeat(14_000))).toBe("14.000 de 15.000 caracteres");
  });
});
