import { createElement, type MouseEvent } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { LoadingButton, type LoadingButtonProps } from "./loading-button";

const icon = createElement("svg", { id: "own-icon" });

function open(props: Partial<LoadingButtonProps>): string {
  return renderToStaticMarkup(
    createElement(LoadingButton, { isPending: false, icon, ...props }, "Salvar"),
  );
}

function click(props: Partial<LoadingButtonProps>) {
  const onClick = vi.fn();
  const preventDefault = vi.fn();
  const button = LoadingButton({ isPending: false, onClick, children: "Salvar", ...props });
  button.props.onClick({ preventDefault } as unknown as MouseEvent<HTMLButtonElement>);
  return { onClick, preventDefault };
}

describe("LoadingButton", () => {
  it("shows its own icon and acts on a click", () => {
    const { onClick, preventDefault } = click({});

    expect(open({})).toContain("own-icon");
    expect(open({})).not.toContain("animate-spin");
    expect(onClick).toHaveBeenCalledOnce();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it("swaps the icon for the spinner while pending, and keeps the keyboard focus", () => {
    const button = open({ isPending: true });

    expect(button).toContain("animate-spin motion-reduce:animate-none");
    expect(button).not.toContain("own-icon");
    expect(button).toContain('aria-disabled="true"');
    expect(button).not.toContain('disabled=""');
  });

  it("neither acts nor submits the form again while pending", () => {
    const { onClick, preventDefault } = click({ isPending: true, type: "submit" });

    expect(onClick).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it("does nothing when unavailable, without looking busy", () => {
    const button = open({ isUnavailable: true });

    expect(button).toContain('aria-disabled="true"');
    expect(button).not.toContain("animate-spin");
    expect(click({ isUnavailable: true }).onClick).not.toHaveBeenCalled();
  });
});
