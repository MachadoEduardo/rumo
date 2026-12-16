"use client";

import { ArrowRight, Upload } from "lucide-react";
import Link from "next/link";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import type { ResumeSummary } from "@/features/resumes/api";
import { ResumeList } from "@/features/resumes/components/resume-list";
import { useResumes } from "@/features/resumes/hooks/use-resumes";
import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { LoadError } from "@/shared/components/load-error";
import { isSessionExpired } from "@/shared/lib/api-client";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

const RECENT_RESUMES = 3;

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Carregando seu painel">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="mt-3 h-6 w-full max-w-md" />
      <Skeleton className="mt-8 h-72 w-full rounded-2xl" />
    </div>
  );
}

function RecentResumes({ resumes }: { resumes: ResumeSummary[] }) {
  return (
    <section aria-labelledby="resumes-title" className="mt-8">
      <div className="flex items-center justify-between gap-4">
        <h2 id="resumes-title" className="text-xl leading-7 font-bold">
          Currículos
        </h2>
        <Button asChild variant="ghost" className="-mr-3 px-3">
          <Link href="/curriculos">
            Ver todos
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <div className="mt-3">
        <ResumeList resumes={resumes.slice(0, RECENT_RESUMES)} />
      </div>
    </section>
  );
}

export function DashboardPage() {
  const account = useCurrentUser();
  const resumesQuery = useResumes();
  const { user } = account;
  const resumes = resumesQuery.data;

  const error = (!user && account.error) || (!resumes && resumesQuery.error);

  if (error && !isSessionExpired(error)) {
    return (
      <LoadError
        title="Não foi possível carregar seu painel"
        onRetry={() => {
          void account.refetch();
          void resumesQuery.refetch();
        }}
        isRetrying={account.isRefetching || resumesQuery.isRefetching}
      />
    );
  }
  if (!user || !resumes) return <DashboardSkeleton />;

  const hasResumes = resumes.length > 0;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl leading-10 font-extrabold [overflow-wrap:anywhere]">
          Olá, {firstNameOf(user.name)}
        </h1>
        {hasResumes && (
          <Button asChild className="w-full sm:w-auto">
            <Link href="/curriculos/novo">
              <Upload aria-hidden="true" />
              Enviar currículo
            </Link>
          </Button>
        )}
      </div>

      {hasResumes ? (
        <RecentResumes resumes={resumes} />
      ) : (
        <GuidedEmptyState
          className="mt-8"
          title="Envie seu primeiro currículo"
          description="O Rumo lê o arquivo, organiza seus dados em seções e você confere tudo antes de comparar com uma vaga."
          action={{ label: "Enviar currículo", href: "/curriculos/novo" }}
        />
      )}
    </div>
  );
}
