import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-xl md:h-12 border border-input bg-background px-4 text-base text-foreground transition-[border-color,box-shadow] duration-200 outline-none",
        "focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/30",
        "aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/20",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
