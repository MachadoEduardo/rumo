import { ArrowRight, CircleAlert, LoaderCircle, ScanSearch } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { DemoRestart } from "@/features/auth/components/demo-restart";
import type { ResumeObstacle as Obstacle } from "@/features/resumes/resume-choice";
import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { PageTitle } from "@/shared/components/page-title";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { formatDay } from "@/shared/lib/format-day";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { OutcomeList } from "../components/outcome-list";
import { jobTitle, type MatchSummary, outcomeText } from "../match-summary";
import { ResumeObstacle } from "../new-match/components/resume-obstacle";

const RECENT_MATCHES = 5;

type MatchesDashboardProps = {
  firstName: string;
  /** Set when no resume is confirmed. */
  obstacle: { obstacle: Obstacle; href: string } | null;
  resumesToReview: { id: string; title: string }[];
  matches: MatchSummary[];
};

type PendingItemProps = { icon: ReactNode; title: string; detail: string; children: ReactNode };

function PendingItem({ icon, title, detail, children }: PendingItemProps) {
  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5">
      <div className="flex min-w-0 gap-3">
        {icon}
        <div className="min-w-0">
          <p className="leading-6 font-semibold">{title}</p>
          <p className="text-sm leading-5 [overflow-wrap:anywhere] text-muted-foreground">
            {detail}
          </p>
        </div>
      </div>
      {children}
    </li>
  );
}

export function MatchesDashboard({
  firstName,
  obstacle,
  resumesToReview,
  matches,
}: MatchesDashboardProps) {
  const analyzing = matches.filter(({ status }) => status === "analyzing");
  const recent = matches.filter(({ status }) => status === "done").slice(0, RECENT_MATCHES);
  const hasMatches = analyzing.length > 0 || recent.length > 0;
  // Without them the guided state below already asks for the one thing that is missing.
  const toReview = !hasMatches && obstacle ? [] : resumesToReview;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageTitle>Olá, {firstName}</PageTitle>
        {hasMatches && !IS_DEMO_MODE && (
          <Button asChild className="w-full sm:w-auto">
            <Link href="/analises/nova">
              <ScanSearch aria-hidden="true" />
              Nova análise
            </Link>
          </Button>
        )}
      </div>

      {(analyzing.length > 0 || toReview.length > 0) && (
        <section aria-labelledby="pending-title" className="mt-8">
          <h2 id="pending-title" className="text-xl leading-7 font-bold">
            Pendências
          </h2>
          <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
            {analyzing.map((match) => (
              <PendingItem
                key={match.id}
                icon={
                  <LoaderCircle
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0 animate-spin text-brand-700 motion-reduce:animate-none"
                    strokeWidth={1.75}
                  />
                }
                title="Análise em andamento"
                detail={`${jobTitle(match.job.title, true)} · Currículo ${match.resume_title}`}
              >
                <Button asChild variant="outline">
                  <Link href={`/analises/${match.id}`}>Acompanhar</Link>
                </Button>
              </PendingItem>
            ))}
            {toReview.map((resume) => (
              <PendingItem
                key={resume.id}
                icon={
                  <CircleAlert
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0 text-warning"
                    strokeWidth={1.75}
                  />
                }
                title="Falta conferir os dados"
                detail={`Currículo ${resume.title}`}
              >
                <Button asChild variant="outline">
                  <Link
                    href={`/curriculos/${resume.id}`}
                    aria-label={`Revisar dados de ${resume.title}`}
                  >
                    Revisar dados
                  </Link>
                </Button>
              </PendingItem>
            ))}
          </ul>
        </section>
      )}

      {recent.length > 0 && (
        <section aria-labelledby="recent-title" className="mt-8">
          <div className="flex items-center justify-between gap-4">
            <h2 id="recent-title" className="text-xl leading-7 font-bold">
              Últimas análises
            </h2>
            <Button asChild variant="ghost" className="-mr-3 px-3">
              <Link href="/vagas">
                Ver vagas
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <div className="mt-3">
            <OutcomeList
              rows={recent.map((match) => ({
                id: match.id,
                href: `/analises/${match.id}`,
                title: jobTitle(match.job.title, false),
                outcome: match,
                details: [
                  match.job.company,
                  `${outcomeText(match)} · ${formatDay(match.created_at)}`,
                  `Currículo ${match.resume_title}`,
                ],
              }))}
            />
          </div>
        </section>
      )}

      {!hasMatches &&
        (IS_DEMO_MODE ? (
          <DemoRestart title="Nenhuma análise para mostrar" />
        ) : obstacle ? (
          <ResumeObstacle {...obstacle} />
        ) : (
          <GuidedEmptyState
            title="Analise sua primeira vaga"
            description="Cole o texto da vaga e escolha um currículo. O Rumo mostra a nota, o que você atende e o que falta."
            action={{ label: "Nova análise", href: "/analises/nova" }}
          />
        ))}
    </div>
  );
}

export function MatchesDashboardSkeleton() {
  return (
    <div role="status" aria-label="Carregando seu painel" className="mx-auto max-w-3xl">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="mt-9 h-7 w-44" />
      {[0, 1, 2].map((row) => (
        <Skeleton key={row} className="mt-3 h-28 w-full rounded-2xl" />
      ))}
    </div>
  );
}
