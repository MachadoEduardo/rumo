import type { MouseEvent } from "react";
import { expect, it, vi } from "vitest";

import { LoadingButton } from "./loading-button";

function click({ isPending }: { isPending: boolean }) {
  const onClick = vi.fn();
  const preventDefault = vi.fn();
  const button = LoadingButton({ type: "submit", isPending, onClick, children: "Enviar" });
  button.props.onClick({ preventDefault } as unknown as MouseEvent<HTMLButtonElement>);
  return { onClick, preventDefault };
}

it("acts and submits the form when it is not pending", () => {
  const { onClick, preventDefault } = click({ isPending: false });

  expect(onClick).toHaveBeenCalledOnce();
  expect(preventDefault).not.toHaveBeenCalled();
});

it("neither acts nor submits the form again while pending", () => {
  const { onClick, preventDefault } = click({ isPending: true });

  expect(onClick).not.toHaveBeenCalled();
  expect(preventDefault).toHaveBeenCalledOnce();
});
