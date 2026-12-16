"use client";

import { LoaderCircle, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { type FormEvent, useRef, useState } from "react";
import { toast } from "sonner";

import { TextField } from "@/shared/components/text-field";
import { Button } from "@/shared/ui/button";

import type { JobNames } from "../../match-summary";

const MAX_LENGTH = 160;

type EditJobDialogProps = {
  job: JobNames;
  onSave: (names: JobNames) => Promise<void>;
  onClose: () => void;
};

export function EditJobDialog({ job, onSave, onClose }: EditJobDialogProps) {
  const [title, setTitle] = useState(job.title ?? "");
  const [company, setCompany] = useState(job.company ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const openedFrom = useRef<Element | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const isDirty = title !== (job.title ?? "") || company !== (job.company ?? "");

  async function save(event: FormEvent) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      await onSave({ title: title.trim() || null, company: company.trim() || null });
      toast.success("Vaga atualizada");
      onClose();
    } catch (failure) {
      setError((failure as Error).message);
      setIsSaving(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={(open) => !open && !isSaving && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-navy/30 duration-200 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          // Without a Dialog.Trigger, Radix does not give the focus back.
          onOpenAutoFocus={(event) => {
            openedFrom.current = document.activeElement;
            event.preventDefault();
            titleRef.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (openedFrom.current instanceof HTMLElement) openedFrom.current.focus();
          }}
          // A stray tap outside must not throw away what was typed.
          onInteractOutside={(event) => isDirty && event.preventDefault()}
          className="fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto rounded-t-3xl bg-popover shadow-lg duration-200 outline-none data-open:animate-in data-open:fade-in-0 max-sm:data-open:slide-in-from-bottom-10 sm:inset-0 sm:m-auto sm:h-fit sm:w-full sm:max-w-xl sm:rounded-3xl sm:data-open:zoom-in-95"
        >
          <div className="flex items-center justify-between gap-4 border-b border-border py-3 pr-3 pl-5 sm:pl-6">
            <Dialog.Title className="text-xl leading-7 font-bold">
              Editar cargo e empresa
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Fechar">
                <X aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          <form onSubmit={save}>
            <div className="grid gap-4 px-5 py-5 sm:px-6">
              <TextField
                ref={titleRef}
                name="title"
                label="Cargo"
                value={title}
                maxLength={MAX_LENGTH}
                autoComplete="off"
                onChange={(event) => setTitle(event.target.value)}
              />
              <TextField
                name="company"
                label="Empresa"
                value={company}
                maxLength={MAX_LENGTH}
                autoComplete="off"
                onChange={(event) => setCompany(event.target.value)}
              />
              {error && (
                <p role="alert" className="text-sm leading-5 font-medium text-danger">
                  {error}
                </p>
              )}
            </div>
            <div className="flex gap-3 border-t border-border px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:justify-end sm:px-6">
              <Button
                variant="outline"
                type="button"
                disabled={isSaving}
                onClick={onClose}
                className="max-sm:flex-1"
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving} className="max-sm:flex-1">
                {isSaving && (
                  <LoaderCircle
                    aria-hidden="true"
                    className="animate-spin motion-reduce:animate-none"
                  />
                )}
                {isSaving ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
