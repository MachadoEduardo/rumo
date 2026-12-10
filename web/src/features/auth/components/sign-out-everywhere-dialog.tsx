"use client";

import { LoaderCircle, MonitorSmartphone } from "lucide-react";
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

import { useSignOutEverywhere } from "../hooks/use-session-actions";

type SignOutEverywhereDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusRef: RefObject<HTMLElement | null>;
};

export function SignOutEverywhereDialog({
  open,
  onOpenChange,
  returnFocusRef,
}: SignOutEverywhereDialogProps) {
  const signOutEverywhere = useSignOutEverywhere();
  const isLeaving = signOutEverywhere.isPending || signOutEverywhere.isSuccess;

  function confirm() {
    signOutEverywhere.mutate(undefined, {
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !isLeaving && onOpenChange(next)}>
      <AlertDialogContent
        // Opened from a menu that is already gone, so focus goes back to the menu's button.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocusRef.current?.focus();
        }}
      >
        <div className="flex size-12 items-center justify-center rounded-full bg-danger-bg text-danger">
          <MonitorSmartphone aria-hidden="true" className="size-6" />
        </div>
        <AlertDialogTitle className="mt-4">Sair de todos os dispositivos?</AlertDialogTitle>
        <AlertDialogDescription className="mt-2">
          Você vai sair da conta neste aparelho e em todos os outros navegadores onde entrou. Para
          voltar, será preciso entrar de novo com email e senha.
        </AlertDialogDescription>

        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="outline" disabled={isLeaving}>
              Cancelar
            </Button>
          </AlertDialogCancel>
          <Button variant="danger" onClick={confirm} disabled={isLeaving}>
            {isLeaving && <LoaderCircle aria-hidden="true" className="animate-spin" />}
            {isLeaving ? "Saindo..." : "Sair de todos"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
