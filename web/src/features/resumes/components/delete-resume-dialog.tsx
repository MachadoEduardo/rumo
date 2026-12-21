"use client";

import { LoaderCircle, Trash2 } from "lucide-react";
import type { RefObject } from "react";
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

import type { ResumeSummary } from "../api";
import { deletionText } from "../deletion-text";
import { useDeleteResume } from "../hooks/use-resumes";

type DeleteResumeDialogProps = {
  resume: ResumeSummary;
  open: boolean;
  onClose: () => void;
  onDeleted: () => void;
  returnFocusRef: RefObject<HTMLElement | null>;
};

export function DeleteResumeDialog({
  resume,
  open,
  onClose,
  onDeleted,
  returnFocusRef,
}: DeleteResumeDialogProps) {
  const deleting = useDeleteResume();

  function confirm() {
    deleting.mutate(resume.id, {
      onSuccess: () => {
        toast.success("Currículo excluído");
        onDeleted();
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !deleting.isPending && onClose()}>
      <AlertDialogContent
        // Opened from a menu that is already gone, so the focus has to be placed by hand.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocusRef.current?.focus();
        }}
      >
        <div className="flex size-12 items-center justify-center rounded-full bg-danger-bg text-danger">
          <Trash2 aria-hidden="true" className="size-6" />
        </div>
        <AlertDialogTitle className="mt-4 [overflow-wrap:anywhere]">
          Excluir {resume.title}?
        </AlertDialogTitle>
        <AlertDialogDescription className="mt-2">
          {deletionText(resume.match_count)}
        </AlertDialogDescription>

        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="outline" disabled={deleting.isPending}>
              Cancelar
            </Button>
          </AlertDialogCancel>
          <Button variant="danger" onClick={confirm} disabled={deleting.isPending}>
            {deleting.isPending && (
              <LoaderCircle
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {deleting.isPending ? "Excluindo..." : "Excluir"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
