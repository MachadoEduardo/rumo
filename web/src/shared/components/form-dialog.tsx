"use client";

import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { type ReactNode, type RefObject, useRef } from "react";

import { Button } from "@/shared/ui/button";

type FormDialogProps = {
  title: string;
  /** With something typed, a tap outside does not close the dialog. */
  isDirty: boolean;
  /** Without it, the focus goes to the first control. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
  /** A form made of a FormDialogBody and a FormDialogFooter. */
  children: ReactNode;
};

/** A sheet at the bottom on phones and a centered dialog on larger screens. */
export function FormDialog({
  title,
  isDirty,
  initialFocusRef,
  onClose,
  children,
}: FormDialogProps) {
  const openedFrom = useRef<Element | null>(null);

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-navy/30 duration-200 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          // Without a Dialog.Trigger, Radix does not give the focus back.
          onOpenAutoFocus={(event) => {
            openedFrom.current = document.activeElement;
            if (!initialFocusRef) return;
            event.preventDefault();
            initialFocusRef.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (openedFrom.current instanceof HTMLElement) openedFrom.current.focus();
          }}
          // A stray tap outside must not throw away what was typed.
          onInteractOutside={(event) => isDirty && event.preventDefault()}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-3xl bg-popover shadow-lg duration-200 outline-none data-open:animate-in data-open:fade-in-0 max-sm:data-open:slide-in-from-bottom-10 sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[85dvh] sm:w-full sm:max-w-xl sm:rounded-3xl sm:data-open:zoom-in-95"
        >
          <div className="flex items-center justify-between gap-4 border-b border-border py-3 pr-3 pl-5 sm:pl-6">
            <Dialog.Title className="text-xl leading-7 font-bold">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Fechar">
                <X aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function FormDialogBody({ children }: { children: ReactNode }) {
  return <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>;
}

export function FormDialogFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3 border-t border-border px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:justify-end sm:px-6">
      {children}
    </div>
  );
}
