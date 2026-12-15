"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useRef } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/shared/ui/button";

import type { DraftWarning, SectionItems } from "../review-draft";
import type { EditableSection, FormValues, SectionDefinition } from "../section-definitions";
import { FormField } from "./form-fields";

type EditItemDialogProps<Key extends EditableSection> = {
  definition: SectionDefinition<Key>;
  /** Null when the item is being added. */
  value: SectionItems[Key] | null;
  warnings: DraftWarning[];
  onSave: (value: SectionItems[Key]) => void;
  onClose: () => void;
};

export function EditItemDialog<Key extends EditableSection>({
  definition,
  value,
  warnings,
  onSave,
  onClose,
}: EditItemDialogProps<Key>) {
  const { register, handleSubmit, control, formState } = useForm<
    FormValues,
    unknown,
    SectionItems[Key]
  >({
    resolver: zodResolver(definition.schema),
    defaultValues: value ? definition.toForm(value) : definition.emptyForm,
  });
  const openedFrom = useRef<Element | null>(null);
  const { errors, isDirty } = formState;
  const currentValues = useWatch({ control });
  const title = value ? definition.editTitle : (definition.adding?.label ?? definition.editTitle);

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-navy/30 duration-200 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          // Without a Dialog.Trigger, Radix does not give the focus back.
          onOpenAutoFocus={() => {
            openedFrom.current = document.activeElement;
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

          <form
            noValidate
            onSubmit={handleSubmit((saved) => onSave(saved))}
            className="flex min-h-0 flex-col"
          >
            <div className="overflow-y-auto px-5 py-5 sm:px-6">
              {warnings.length > 0 && (
                <ul className="mb-5 space-y-1 rounded-xl bg-warning-bg px-3 py-2 text-sm leading-5 font-medium text-warning">
                  {warnings.map((warning) => (
                    <li key={warning.id}>{warning.message}</li>
                  ))}
                </ul>
              )}
              <div className="grid grid-cols-2 gap-4">
                {definition.fields.map((field) => (
                  <FormField
                    key={field.name}
                    field={field}
                    registration={register(field.name)}
                    error={errors[field.name]?.message as string | undefined}
                    isDisabled={field.disabledBy ? Boolean(currentValues[field.disabledBy]) : false}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-3 border-t border-border px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:justify-end sm:px-6">
              <Button variant="outline" type="button" onClick={onClose} className="max-sm:flex-1">
                Cancelar
              </Button>
              <Button type="submit" className="max-sm:flex-1">
                {value ? "Aplicar" : "Adicionar"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
