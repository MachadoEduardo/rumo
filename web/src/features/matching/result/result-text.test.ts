import { expect, it } from "vitest";

import type { MatchItem } from "../match-result";
import { groupItems } from "./result-text";

function gap(text: string, changes: Partial<MatchItem>) {
  return { text, type: "required", classification: "partial", points: 7, ...changes } as MatchItem;
}

const items = [
  gap("Inglês", { type: "preferred", points: 3 }),
  gap("Excel", {}),
  gap("1 ano como analista", { classification: "missing", points: 13 }),
  gap("Python", { type: "preferred", classification: "missing", points: 7 }),
  gap("SQL", { classification: "meets", points: 0 }),
];

it("puts required gaps first and the heavier ones on top", () => {
  expect(groupItems(items).gaps.map(({ text }) => text)).toEqual([
    "1 ano como analista",
    "Excel",
    "Python",
    "Inglês",
  ]);
});
