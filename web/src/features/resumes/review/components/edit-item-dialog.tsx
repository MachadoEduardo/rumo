"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { FormDialog, FormDialogBody, FormDialogFooter } from "@/shared/components/form-dialog";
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
  const { errors, isDirty } = formState;
  const currentValues = useWatch({ control });
  const title = value ? definition.editTitle : (definition.adding?.label ?? definition.editTitle);

  return (
    <FormDialog title={title} isDirty={isDirty} onClose={onClose}>
      <form
        noValidate
        onSubmit={handleSubmit((saved) => onSave(saved))}
        className="flex min-h-0 flex-col"
      >
        <FormDialogBody>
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
        </FormDialogBody>
        <FormDialogFooter>
          <Button variant="outline" type="button" onClick={onClose} className="max-sm:flex-1">
            Cancelar
          </Button>
          <Button type="submit" className="max-sm:flex-1">
            {value ? "Aplicar" : "Adicionar"}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
}
