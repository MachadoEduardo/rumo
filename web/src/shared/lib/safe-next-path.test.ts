import { describe, expect, it } from "vitest";

import { DEFAULT_SIGNED_IN_PATH, safeNextPath, signInPathFor } from "./safe-next-path";

describe("safeNextPath", () => {
  it.each(["/painel", "/painel?aba=historico", "/curriculos/123"])(
    "keeps internal path %s",
    (path) => {
      expect(safeNextPath(path)).toBe(path);
    },
  );

  it.each([
    null,
    undefined,
    "",
    "painel",
    "https://outro-site.com",
    "//outro-site.com",
    "/\\outro-site.com",
    "/..//outro-site.com",
    "/painel/..//outro-site.com",
    "/%2e%2e//outro-site.com",
    "/\t/outro-site.com",
    "javascript:alert(1)",
    "/painel\n",
  ])("falls back to the dashboard for %j", (value) => {
    expect(safeNextPath(value)).toBe(DEFAULT_SIGNED_IN_PATH);
  });
});

describe("signInPathFor", () => {
  it("encodes the page to return to", () => {
    expect(signInPathFor("/painel?aba=historico")).toBe("/entrar?next=%2Fpainel%3Faba%3Dhistorico");
  });
});
