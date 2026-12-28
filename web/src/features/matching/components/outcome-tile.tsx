import { Briefcase, CircleHelp, CircleX, LoaderCircle, type LucideIcon } from "lucide-react";

import type { ScoreBand } from "@/shared/components/diagnosis/score-ring";
import { cn } from "@/shared/lib/utils";

import type { MatchOutcome } from "../match-summary";

const bandColors: Record<ScoreBand, string> = {
  good: "bg-success-bg text-success",
  average: "bg-warning-bg text-warning",
  low: "bg-danger-bg text-danger",
};

const icons: Record<"none" | MatchOutcome["status"], { Icon: LucideIcon; colors: string }> = {
  none: { Icon: Briefcase, colors: "bg-muted text-muted-foreground" },
  done: { Icon: CircleHelp, colors: "bg-muted text-muted-foreground" },
  analyzing: { Icon: LoaderCircle, colors: "bg-brand-50 text-primary" },
  failed: { Icon: CircleX, colors: "bg-danger-bg text-danger" },
};

const tileClass = "flex size-14 shrink-0 flex-col items-center justify-center rounded-xl";

/** The score, or an icon for what happened instead. The text beside it says the same in words. */
export function OutcomeTile({ outcome }: { outcome: MatchOutcome | null }) {
  if (outcome?.status === "done" && outcome.band) {
    return (
      <p className={cn(tileClass, bandColors[outcome.band])}>
        <span className="sr-only">Nota {outcome.score} de 100</span>
        <span aria-hidden="true" className="font-heading text-2xl leading-6 font-extrabold">
          {outcome.score}
        </span>
        <span aria-hidden="true" className="text-xs leading-4 font-medium">
          de 100
        </span>
      </p>
    );
  }

  const { Icon, colors } = icons[outcome?.status ?? "none"];
  return (
    <span aria-hidden="true" className={cn(tileClass, colors)}>
      <Icon
        strokeWidth={1.75}
        className={cn(
          "size-6",
          outcome?.status === "analyzing" && "animate-spin motion-reduce:animate-none",
        )}
      />
    </span>
  );
}
