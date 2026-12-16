"use client";

import { LoaderCircle, Trash2 } from "lucide-react";
import { type RefObject, useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";

import { deletionText, type JobDetail } from "../../match-summary";

type DeleteJobDialogProps = {
  job: JobDetail;
  open: boolean;
  onDelete: () => Promise<void>;
  onDeleted: () => void;
  onClose: () => void;
  returnFocusRef: RefObject<HTMLElement | null>;
};

export function DeleteJobDialog({
  job,
  open,
  onDelete,
  onDeleted,
  onClose,
  returnFocusRef,
}: DeleteJobDialogProps) {
  const [isPending, setIsPending] = useState(false);

  async function confirm() {
    setIsPending(true);
    try {
      await onDelete();
      toast.success("Vaga excluída");
      onDeleted();
    } catch (error) {
      toast.error((error as Error).message);
      setIsPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !isPending && onClose()}>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocusRef.current?.focus();
        }}
      >
        <div className="flex size-12 items-center justify-center rounded-full bg-danger-bg text-danger">
          <Trash2 aria-hidden="true" className="size-6" />
        </div>
        <AlertDialogTitle className="mt-4 [overflow-wrap:anywhere]">
          {job.title ? `Excluir ${job.title}?` : "Excluir esta vaga?"}
        </AlertDialogTitle>
        <AlertDialogDescription className="mt-2">
          {deletionText(job.matches.length)}
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="outline" disabled={isPending}>
              Cancelar
            </Button>
          </AlertDialogCancel>
          <Button variant="danger" onClick={confirm} disabled={isPending}>
            {isPending && (
              <LoaderCircle
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {isPending ? "Excluindo..." : "Excluir"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
