import { ScanSearch } from "lucide-react";
import Link from "next/link";

import { DemoRestart } from "@/features/auth/components/demo-restart";
import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { PageTitle } from "@/shared/components/page-title";
import { countOf } from "@/shared/lib/count-of";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { formatDay } from "@/shared/lib/format-day";
import { Button } from "@/shared/ui/button";

import { OutcomeList, OutcomeListSkeleton } from "../components/outcome-list";
import { type JobSummary, jobTitle, outcomeText } from "../match-summary";

type JobsPageProps = {
  /** Undefined while loading. */
  jobs: JobSummary[] | undefined;
};

function outcomeDetail({ latest_match, match_count }: JobSummary): string {
  const outcome = outcomeText(latest_match);
  return match_count > 0 ? `${outcome} · ${countOf(match_count, "análise", "análises")}` : outcome;
}

export function JobsPage({ jobs }: JobsPageProps) {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageTitle>Minhas vagas</PageTitle>
        {!IS_DEMO_MODE && jobs && jobs.length > 0 && (
          <Button asChild className="w-full sm:w-auto">
            <Link href="/analises/nova">
              <ScanSearch aria-hidden="true" />
              Nova análise
            </Link>
          </Button>
        )}
      </div>

      <div className="mt-6">
        {!jobs && <OutcomeListSkeleton label="Carregando suas vagas" />}
        {jobs && jobs.length > 0 && (
          <OutcomeList
            rows={jobs.map((job) => ({
              id: job.id,
              href: `/vagas/${job.id}`,
              title: jobTitle(job.title, job.latest_match?.status === "analyzing"),
              outcome: job.latest_match,
              details: [
                job.company,
                outcomeDetail(job),
                `Adicionada em ${formatDay(job.created_at)}`,
              ],
            }))}
          />
        )}
        {jobs?.length === 0 && IS_DEMO_MODE && <DemoRestart title="Nenhuma vaga por aqui" />}
        {jobs?.length === 0 && !IS_DEMO_MODE && (
          <GuidedEmptyState
            title="Nenhuma vaga por aqui"
            description="Cole o texto de uma vaga para comparar com o seu currículo. Ela fica guardada aqui com a nota."
            action={{ label: "Nova análise", href: "/analises/nova" }}
          />
        )}
      </div>
    </div>
  );
}
