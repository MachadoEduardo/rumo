import { describe, expect, it } from "vitest";

import { resumeReturnPath, returnPathFrom, withReturnPath } from "./return-path";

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

describe("withReturnPath", () => {
  it("writes the way back in the address, only when there is one", () => {
    expect(withReturnPath("/curriculos/novo", "/ats")).toBe("/curriculos/novo?volta=%2Fats");
    expect(withReturnPath("/curriculos/novo", null)).toBe("/curriculos/novo");
  });
});

describe("resumeReturnPath", () => {
  it("leads to the resume in the section the person came from", () => {
    expect(resumeReturnPath("/ats", "resume-1")).toBe("/ats/resume-1");
    expect(resumeReturnPath(null, "resume-1")).toBeNull();
  });
});
