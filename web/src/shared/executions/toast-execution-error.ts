import { toast } from "sonner";

import { activeExecutionHref } from "./active-execution";

/** With "Acompanhar" when something else is already running. */
export function toastExecutionError(error: Error, open: (href: string) => void): void {
  const href = activeExecutionHref(error);
  toast.error(error.message, {
    action: href ? { label: "Acompanhar", onClick: () => open(href) } : undefined,
  });
}
