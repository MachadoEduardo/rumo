import { expect, it } from "vitest";

import { countOf } from "./count-of";

it("uses the singular only for one", () => {
  expect(countOf(0, "ponto", "pontos")).toBe("0 pontos");
  expect(countOf(1, "ponto", "pontos")).toBe("1 ponto");
  expect(countOf(2, "ponto", "pontos")).toBe("2 pontos");
});
