import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Notice, type NoticeProps } from "./notice";

function open(props: Omit<NoticeProps, "children">): string {
  return renderToStaticMarkup(createElement(Notice, props as NoticeProps, "Mensagem"));
}

describe("Notice", () => {
  it("colors the box by tone and hides the icon from screen readers", () => {
    const notice = open({ tone: "danger", role: "alert" });

    expect(notice).toContain('role="alert"');
    expect(notice).toContain("bg-danger-bg");
    expect(notice).toContain("text-danger");
    expect(notice).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(notice).toContain("Mensagem");
  });

  it("is only announced when asked to", () => {
    expect(open({ tone: "warning" })).not.toContain("role=");
  });
});
