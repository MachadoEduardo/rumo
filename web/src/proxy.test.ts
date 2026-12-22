import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";

import nextConfig from "../next.config";
import { navLinks } from "./features/app-shell/nav-links";
import { config } from "./proxy";

const asksForSignIn = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig, url });

describe("pages that ask for sign-in", () => {
  it.each(navLinks.map(({ href }) => href))(
    "include %s, of the menu, and what is inside",
    (href) => {
      expect(asksForSignIn(href)).toBe(true);
      expect(asksForSignIn(`${href}/123`)).toBe(true);
    },
  );

  it("do not include the landing page", () => {
    expect(asksForSignIn("/")).toBe(false);
  });
});
