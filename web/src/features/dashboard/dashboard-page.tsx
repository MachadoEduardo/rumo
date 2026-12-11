"use client";

import { RotateCw } from "lucide-react";
import { toast } from "sonner";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Carregando seu painel">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="mt-3 h-6 w-full max-w-md" />
      <Skeleton className="mx-auto mt-16 h-72 w-full max-w-md rounded-2xl" />
    </div>
  );
}

function DashboardError({ onRetry, isRetrying }: { onRetry: () => void; isRetrying: boolean }) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-6 py-12 text-center"
    >
      <AnimatedDumo state="error" className="w-28" />
      <div>
        <h1 className="text-2xl leading-8 font-bold">Não foi possível carregar seu painel</h1>
        <p className="mt-2 leading-6 text-muted-foreground">
          A conexão com o servidor falhou. Seus dados continuam salvos.
        </p>
      </div>
      <Button onClick={onRetry} disabled={isRetrying} className="w-full sm:w-auto">
        <RotateCw aria-hidden="true" className={isRetrying ? "animate-spin" : undefined} />
        Tentar de novo
      </Button>
    </div>
  );
}

export function DashboardPage() {
  const { data: user, isPending, isError, refetch, isRefetching } = useCurrentUser();

  if (isPending) return <DashboardSkeleton />;
  if (isError || !user) {
    return <DashboardError onRetry={() => void refetch()} isRetrying={isRefetching} />;
  }

  return (
    <>
      <h1 className="text-3xl leading-10 font-extrabold">Olá, {firstNameOf(user.name)}</h1>
      <p className="mt-2 leading-6 text-muted-foreground">
        Seus currículos e análises vão aparecer aqui.
      </p>

      <GuidedEmptyState
        className="mt-8"
        title="Envie seu primeiro currículo"
        description="Com o currículo e uma vaga, o Rumo mostra requisito por requisito o que você já comprova e o que falta."
        action={{
          label: "Enviar currículo",
          onClick: () => toast.info("O envio de currículos ainda está em construção."),
        }}
      />
    </>
  );
}
