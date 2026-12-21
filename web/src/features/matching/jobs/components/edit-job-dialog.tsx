"use client";

import { LoaderCircle } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { toast } from "sonner";

import { FormDialog, FormDialogBody, FormDialogFooter } from "@/shared/components/form-dialog";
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
    <FormDialog
      title="Editar cargo e empresa"
      isDirty={isDirty}
      initialFocusRef={titleRef}
      onClose={() => !isSaving && onClose()}
    >
      <form onSubmit={save} className="flex min-h-0 flex-col">
        <FormDialogBody>
          <div className="grid gap-4">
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
        </FormDialogBody>
        <FormDialogFooter>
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
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
}
