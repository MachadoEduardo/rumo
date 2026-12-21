import { ScanSearch } from "lucide-react";
import Link from "next/link";

import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { Button } from "@/shared/ui/button";

import { OutcomeList, OutcomeListSkeleton } from "../components/outcome-list";
import { type JobSummary, jobTitle, outcomeText } from "../match-summary";
import { countOf, formatDay } from "../result/result-text";

type JobsPageProps = {
  /** Undefined while loading. */
  jobs: JobSummary[] | undefined;
  hrefs: { newMatch: string; job: (id: string) => string };
};

function outcomeDetail({ latest_match, match_count }: JobSummary): string {
  const outcome = outcomeText(latest_match);
  return match_count > 0 ? `${outcome} · ${countOf(match_count, "análise", "análises")}` : outcome;
}

export function JobsPage({ jobs, hrefs }: JobsPageProps) {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl leading-10 font-extrabold">Minhas vagas</h1>
        {jobs && jobs.length > 0 && (
          <Button asChild className="w-full sm:w-auto">
            <Link href={hrefs.newMatch}>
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
              href: hrefs.job(job.id),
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
        {jobs?.length === 0 && (
          <GuidedEmptyState
            title="Nenhuma vaga por aqui"
            description="Cole o texto de uma vaga para comparar com o seu currículo. Ela fica guardada aqui com a nota."
            action={{ label: "Nova análise", href: hrefs.newMatch }}
          />
        )}
      </div>
    </div>
  );
}
