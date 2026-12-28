import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

/** With `tabIndex={-1}` and a `ref`, it can receive the focus when the content of the page changes. */
export function PageTitle({ className, ...props }: ComponentProps<"h1">) {
  return (
    <h1
      className={cn(
        "text-3xl leading-10 font-extrabold [overflow-wrap:anywhere] outline-none",
        className,
      )}
      {...props}
    />
  );
}
