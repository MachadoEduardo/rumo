import { describe, expect, it } from "vitest";

import { resumeReturnPath, returnPathFrom, withReturnPath } from "./return-path";

describe("returnPathFrom", () => {
  it("accepts a page of the site", () => {
    expect(returnPathFrom({ volta: "/ats" })).toBe("/ats");
  });

  it.each([
    undefined,
    "",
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

  it("does not become another site's address when joined with the id", () => {
    expect(resumeReturnPath("/", "outro-site.com")).toBeNull();
  });
});
