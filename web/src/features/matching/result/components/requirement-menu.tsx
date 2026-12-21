"use client";

import { ArrowUpDown, EllipsisVertical, ListX, LoaderCircle } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

import type { MatchItem, RequirementCorrection } from "../../match-result";

export function requirementMenuId(itemId: string): string {
  return `menu-${itemId}`;
}

type RequirementMenuProps = {
  item: MatchItem;
  isSaving: boolean;
  onCorrect: (correction: RequirementCorrection) => void;
};

export function RequirementMenu({ item, isSaving, onCorrect }: RequirementMenuProps) {
  const otherType = item.type === "required" ? "preferred" : "required";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        id={requirementMenuId(item.id)}
        aria-label={`Corrigir requisito: ${item.text}`}
        aria-busy={isSaving}
        className="-mt-2 -mr-2 flex size-11 shrink-0 scroll-mt-40 scroll-mb-24 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 data-[state=open]:bg-muted lg:scroll-mt-24"
      >
        {isSaving ? (
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin" strokeWidth={1.75} />
        ) : (
          <EllipsisVertical aria-hidden="true" className="size-5" strokeWidth={1.75} />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        collisionPadding={{ top: 76, bottom: 12, left: 12, right: 12 }}
        className="w-76 max-w-[calc(100vw-1.5rem)]"
      >
        <DropdownMenuLabel className="text-sm leading-5 text-muted-foreground">
          Na vaga: <span className="text-foreground">“{item.source_quote}”</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={isSaving} onSelect={() => onCorrect({ type: otherType })}>
          <ArrowUpDown aria-hidden="true" strokeWidth={1.75} />
          {otherType === "preferred" ? "Tornar diferencial" : "Tornar obrigatório"}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={isSaving} onSelect={() => onCorrect({ is_removed: true })}>
          <ListX aria-hidden="true" strokeWidth={1.75} />
          Remover da análise
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-sm leading-5 text-muted-foreground">
          A correção vale para todas as análises desta vaga.
        </DropdownMenuLabel>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
