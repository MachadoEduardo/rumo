import { describe, expect, it } from "vitest";

import { returnPathFrom } from "./return-path";

describe("returnPathFrom", () => {
  it("accepts the section that shows each resume", () => {
    expect(returnPathFrom({ volta: "/ats" })).toBe("/ats");
  });

  it.each([
    undefined,
    "",
    "/",
    "/painel",
    ["/ats", "/ats"],
    "https://outro-site.com",
    "//outro-site.com",
    "/\\outro-site.com",
    "/..//outro-site.com",
    "javascript:alert(1)",
  ])("ignores %j", (value) => {
    expect(returnPathFrom({ volta: value })).toBeNull();
  });
});
