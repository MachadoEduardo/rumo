"use client";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import {
  MatchesDashboard,
  MatchesDashboardSkeleton,
} from "@/features/matching/dashboard/matches-dashboard";
import { useRecentMatches } from "@/features/matching/hooks/use-jobs";
import { confirmedResumes, resumeObstacle } from "@/features/matching/new-match/resume-choice";
import { useResumes } from "@/features/resumes/hooks/use-resumes";
import { LoadError } from "@/shared/components/load-error";
import { isSessionExpired } from "@/shared/lib/api-client";

const RESUMES = "/curriculos";

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function DashboardPage() {
  const account = useCurrentUser();
  const resumesQuery = useResumes();
  const matchesQuery = useRecentMatches();
  const { user } = account;
  const resumes = resumesQuery.data;
  const matches = matchesQuery.data;

  const error =
    (!user && account.error) ||
    (!resumes && resumesQuery.error) ||
    (!matches && matchesQuery.error);

  if (error && !isSessionExpired(error)) {
    return (
      <LoadError
        title="Não foi possível carregar seu painel"
        onRetry={() => {
          void account.refetch();
          void resumesQuery.refetch();
          void matchesQuery.refetch();
        }}
        isRetrying={account.isRefetching || resumesQuery.isRefetching || matchesQuery.isRefetching}
      />
    );
  }
  if (!user || !resumes || !matches) return <MatchesDashboardSkeleton />;

  const missing = confirmedResumes(resumes).length > 0 ? null : resumeObstacle(resumes);

  return (
    <MatchesDashboard
      firstName={firstNameOf(user.name)}
      obstacle={missing?.obstacle ?? null}
      resumesToReview={resumes
        .filter(({ status }) => status === "ready_for_review")
        .map(({ id, title }) => ({ id, title }))}
      matches={matches}
      hrefs={{
        newMatch: "/analises/nova",
        jobs: "/vagas",
        match: (id) => `/analises/${id}`,
        resume: (id) => `${RESUMES}/${id}`,
        obstacle: missing?.href ?? RESUMES,
      }}
    />
  );
}
