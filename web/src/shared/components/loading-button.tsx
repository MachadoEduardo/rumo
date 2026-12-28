import { LoaderCircle } from "lucide-react";
import type { ComponentProps, MouseEvent, ReactNode } from "react";

import { Button } from "@/shared/ui/button";

export type LoadingButtonProps = Omit<
  ComponentProps<typeof Button>,
  "asChild" | "disabled" | "aria-disabled"
> & {
  isPending: boolean;
  /** Blocks the button for a reason other than waiting, such as nothing to save. */
  isUnavailable?: boolean;
  /** Gives its place to the spinner while pending. */
  icon?: ReactNode;
  pendingIcon?: ReactNode;
};

export function LoadingButton({
  isPending,
  isUnavailable = false,
  icon,
  pendingIcon = (
    <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
  ),
  onClick,
  children,
  ...props
}: LoadingButtonProps) {
  const isBlocked = isPending || isUnavailable;

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (isBlocked) {
      // Pressing Enter in a form field also clicks its submit button.
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    // Not `disabled`, which would take the focus away from the keyboard.
    <Button {...props} aria-disabled={isBlocked} onClick={handleClick}>
      {isPending ? pendingIcon : icon}
      {children}
    </Button>
  );
}
