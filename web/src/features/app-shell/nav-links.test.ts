import { describe, expect, it } from "vitest";

import { currentLinkIndex } from "./nav-links";

describe("currentLinkIndex", () => {
  it("finds the link of the open page", () => {
    expect(currentLinkIndex("/painel")).toBe(0);
    expect(currentLinkIndex("/vagas")).toBe(2);
  });

  it("keeps the area marked inside its pages", () => {
    expect(currentLinkIndex("/curriculos/novo")).toBe(1);
  });

  it("marks nothing outside the areas of the menu", () => {
    expect(currentLinkIndex("/analises/123")).toBe(-1);
    expect(currentLinkIndex("/vagas-antigas")).toBe(-1);
  });
});
