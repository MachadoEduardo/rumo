import { cn } from "@/shared/lib/utils";

import { PaperPlane } from "./paper-plane";

type LogoMarkProps = {
  className?: string;
};

export function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg
      viewBox="1 12 108 64"
      fill="none"
      aria-hidden="true"
      className={cn("h-7 w-auto", className)}
    >
      <PaperPlane strokeWidth={5} />
    </svg>
  );
}

type LogoProps = {
  className?: string;
};

export function Logo({ className }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="font-heading text-2xl font-extrabold tracking-tight text-foreground">
        Rumo
      </span>
    </span>
  );
}
