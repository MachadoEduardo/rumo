"use client";

import { toast } from "sonner";

import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";

import { useSignOut } from "../hooks/use-session-actions";

/** A demo account cannot send anything, so what was deleted only comes back in a new one. */
export function DemoRestart({ title }: { title: string }) {
  const signOut = useSignOut();

  return (
    <GuidedEmptyState
      title={title}
      description="Para começar de novo, saia da conta e abra a demonstração outra vez."
      action={{
        label: "Sair da conta",
        onClick: () =>
          signOut.mutate(undefined, { onError: (error) => toast.error(error.message) }),
      }}
    />
  );
}
