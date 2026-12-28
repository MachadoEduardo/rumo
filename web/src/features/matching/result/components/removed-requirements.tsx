import { ChevronDown, RotateCcw } from "lucide-react";

import { countOf } from "@/shared/lib/count-of";
import { Button } from "@/shared/ui/button";

import type { MatchItem } from "../../match-result";
import { requirementTypes } from "../result-text";

type RemovedRequirementsProps = {
  items: MatchItem[];
  savingId: string | null;
  onRestore: (item: MatchItem) => void;
};

export function RemovedRequirements({ items, savingId, onRestore }: RemovedRequirementsProps) {
  return (
    <details className="group rounded-2xl border border-border bg-card">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:px-6 [&::-webkit-details-marker]:hidden">
        {countOf(items.length, "requisito removido", "requisitos removidos")}
        <ChevronDown
          aria-hidden="true"
          className="size-5 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
          strokeWidth={1.75}
        />
      </summary>
      <ul className="divide-y divide-border border-t border-border">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6"
          >
            <div className="min-w-0 flex-1 basis-44">
              <p className="leading-6 font-medium [overflow-wrap:anywhere]">{item.text}</p>
              <p className="text-sm leading-5 text-muted-foreground">
                {requirementTypes[item.type]}
              </p>
            </div>
            <Button
              variant="outline"
              aria-label={`Restaurar ${item.text}`}
              aria-busy={item.id === savingId}
              onClick={() => onRestore(item)}
            >
              <RotateCcw aria-hidden="true" />
              Restaurar
            </Button>
          </li>
        ))}
      </ul>
    </details>
  );
}
