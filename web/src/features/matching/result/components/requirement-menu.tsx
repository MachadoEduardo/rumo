"use client";

import { ArrowUpDown, EllipsisVertical, ListX, LoaderCircle } from "lucide-react";
import { DropdownMenu } from "radix-ui";

import type { MatchItem, RequirementCorrection } from "../../match-result";

const itemClass =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-base transition-colors outline-none select-none data-highlighted:bg-muted [&_svg]:size-5 [&_svg]:text-muted-foreground";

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
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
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
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          collisionPadding={{ top: 76, bottom: 12, left: 12, right: 12 }}
          className="z-50 w-76 max-w-[calc(100vw-1.5rem)] rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-card data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <DropdownMenu.Label className="px-3 py-2 text-sm leading-5 text-muted-foreground">
            Na vaga: <span className="text-foreground">“{item.source_quote}”</span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            disabled={isSaving}
            onSelect={() => onCorrect({ type: otherType })}
            className={itemClass}
          >
            <ArrowUpDown aria-hidden="true" strokeWidth={1.75} />
            {otherType === "preferred" ? "Tornar diferencial" : "Tornar obrigatório"}
          </DropdownMenu.Item>
          <DropdownMenu.Item
            disabled={isSaving}
            onSelect={() => onCorrect({ is_removed: true })}
            className={itemClass}
          >
            <ListX aria-hidden="true" strokeWidth={1.75} />
            Remover da análise
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Label className="px-3 py-2 text-sm leading-5 text-muted-foreground">
            A correção vale para todas as análises desta vaga.
          </DropdownMenu.Label>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
