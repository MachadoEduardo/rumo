import { RequirementBadge } from "@/shared/components/diagnosis/requirement-badge";
import { cn } from "@/shared/lib/utils";

import type { GapAnswer as Answer, MatchItem, RequirementCorrection } from "../../match-result";
import { pointsText, requirementTypes } from "../result-text";
import { GapAnswer } from "./gap-answer";
import { RequirementExplanation } from "./requirement-explanation";
import { RequirementMenu } from "./requirement-menu";

type GapCardProps = {
  item: MatchItem;
  resumeHref: string;
  isSaving: boolean;
  isHighlighted: boolean;
  onAnswer: (answer: Answer | null) => Promise<boolean>;
  onCorrect: (correction: RequirementCorrection) => void;
};

export function GapCard({
  item,
  resumeHref,
  isSaving,
  isHighlighted,
  onAnswer,
  onCorrect,
}: GapCardProps) {
  return (
    <li
      className={cn(
        "rounded-2xl border border-border bg-card p-4 transition-shadow duration-300 sm:p-6",
        isHighlighted && "ring-3 ring-ring/40",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <RequirementBadge status={item.classification === "partial" ? "partial" : "missing"} />
          <h3 className="mt-2 text-lg leading-6 font-bold [overflow-wrap:anywhere]">{item.text}</h3>
          <p className="mt-1 text-sm leading-5 text-muted-foreground">
            <span className="font-semibold text-foreground">{requirementTypes[item.type]}</span>,{" "}
            {pointsText(item.points)}
          </p>
        </div>
        <RequirementMenu item={item} isSaving={isSaving} onCorrect={onCorrect} />
      </div>
      <RequirementExplanation item={item} />
      <GapAnswer item={item} resumeHref={resumeHref} onAnswer={onAnswer} />
    </li>
  );
}
