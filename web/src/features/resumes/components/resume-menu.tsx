"use client";

import { EllipsisVertical, Trash2 } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useRef } from "react";

import type { ResumeSummary } from "../api";

type ResumeMenuProps = {
  resume: ResumeSummary;
  onDelete: (menuButton: HTMLElement | null) => void;
};

export function ResumeMenu({ resume, onDelete }: ResumeMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        ref={triggerRef}
        aria-label={`Opções de ${resume.title}`}
        className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 data-[state=open]:bg-muted"
      >
        <EllipsisVertical aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="z-50 w-64 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-card data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          {resume.status === "importing" ? (
            <DropdownMenu.Label className="px-3 py-2 leading-6 text-muted-foreground">
              Espere a leitura terminar para excluir.
            </DropdownMenu.Label>
          ) : (
            <DropdownMenu.Item
              onSelect={() => onDelete(triggerRef.current)}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-base text-danger transition-colors outline-none select-none data-highlighted:bg-danger-bg data-highlighted:text-danger-hover"
            >
              <Trash2 aria-hidden="true" className="size-5" strokeWidth={1.75} />
              Excluir currículo
            </DropdownMenu.Item>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
