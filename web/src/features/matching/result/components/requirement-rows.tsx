import { CircleCheck, CircleHelp } from "lucide-react";

import { cn } from "@/shared/lib/utils";

import type { MatchItem, RequirementCorrection } from "../../match-result";
import { requirementTypes } from "../result-text";
import { RequirementExplanation } from "./requirement-explanation";
import { RequirementMenu } from "./requirement-menu";

type RequirementRowsProps = {
  items: MatchItem[];
  savingId: string | null;
  highlightedId: string | null;
  onCorrect: (item: MatchItem, correction: RequirementCorrection) => void;
};

export function RequirementRows({
  items,
  savingId,
  highlightedId,
  onCorrect,
}: RequirementRowsProps) {
  return (
    <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
      {items.map((item) => {
        const isMet = item.classification === "meets";
        const Icon = isMet ? CircleCheck : CircleHelp;
        return (
          <li
            key={item.id}
            className={cn(
              "flex items-start gap-3 p-4 transition-shadow duration-300 first:rounded-t-2xl last:rounded-b-2xl sm:px-6",
              item.id === highlightedId && "ring-3 ring-ring/40",
            )}
          >
            <Icon
              aria-hidden="true"
              className={cn(
                "mt-0.5 size-5 shrink-0",
                isMet ? "text-success" : "text-muted-foreground",
              )}
              strokeWidth={1.75}
            />
            <div className="min-w-0 flex-1">
              <h3 className="font-sans leading-6 font-semibold tracking-normal [overflow-wrap:anywhere]">
                {item.text}
              </h3>
              <p className="text-sm leading-5 text-muted-foreground">
                {requirementTypes[item.type]}
              </p>
              <RequirementExplanation item={item} />
            </div>
            <RequirementMenu
              item={item}
              isSaving={item.id === savingId}
              onCorrect={(correction) => onCorrect(item, correction)}
            />
          </li>
        );
      })}
    </ul>
  );
}
