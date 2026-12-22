import { describe, expect, it } from "vitest";

import { currentLinkIndex, navLinks } from "./nav-links";

const currentLabel = (pathname: string) => navLinks[currentLinkIndex(pathname)]?.label;

describe("currentLinkIndex", () => {
  it("finds the link of the open page", () => {
    expect(currentLabel("/painel")).toBe("Painel");
    expect(currentLabel("/vagas")).toBe("Vagas");
    expect(currentLabel("/ats")).toBe("Currículo ATS");
  });

  it("keeps the area marked inside its pages", () => {
    expect(currentLabel("/curriculos/novo")).toBe("Currículos");
    expect(currentLabel("/ats/123")).toBe("Currículo ATS");
  });

  it("marks nothing outside the areas of the menu", () => {
    expect(currentLinkIndex("/analises/123")).toBe(-1);
    expect(currentLinkIndex("/vagas-antigas")).toBe(-1);
  });
});
