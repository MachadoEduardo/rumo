"use client";

import { Pencil, ScanSearch, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { BackLink } from "@/shared/components/back-link";
import { PageTitle } from "@/shared/components/page-title";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { formatDay } from "@/shared/lib/format-day";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { JobText } from "../components/job-text";
import { OutcomeList, OutcomeListSkeleton } from "../components/outcome-list";
import { type JobDetail, type JobNames, jobTitle, outcomeText } from "../match-summary";
import { formatMoment } from "../result/result-text";
import { DeleteJobDialog } from "./components/delete-job-dialog";
import { EditJobDialog } from "./components/edit-job-dialog";

type JobPageProps = {
  job: JobDetail;
  onRename: (names: JobNames) => Promise<void>;
  onDelete: () => Promise<void>;
  onDeleted: () => void;
};

export function JobPage({ job, onRename, onDelete, onDeleted }: JobPageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const isAnalyzing = job.matches.some(({ status }) => status === "analyzing");
  const hasMatches = job.matches.length > 0;
  const otherResumeLabel = IS_DEMO_MODE ? "Analisar de novo" : "Analisar com outro currículo";
  // The first step of the analysis is what fills in the title and the company.
  const isBeingRead = isAnalyzing && job.title === null;

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href="/vagas" label="Vagas" />
      <PageTitle className="mt-3">{jobTitle(job.title, isAnalyzing)}</PageTitle>
      {job.company && <p className="mt-1 text-lg [overflow-wrap:anywhere]">{job.company}</p>}
      <p className="mt-1 text-sm leading-5 text-muted-foreground">
        Adicionada em {formatDay(job.created_at)}
      </p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Button asChild>
          <Link href={`/analises/nova?vaga=${job.id}`}>
            <ScanSearch aria-hidden="true" />
            {hasMatches ? otherResumeLabel : "Analisar com um currículo"}
          </Link>
        </Button>
        {!isBeingRead && !IS_DEMO_MODE && (
          <Button variant="outline" onClick={() => setIsEditing(true)}>
            <Pencil aria-hidden="true" />
            Editar cargo e empresa
          </Button>
        )}
      </div>

      <section aria-labelledby="matches-title" className="mt-8">
        <h2 id="matches-title" className="text-xl leading-7 font-bold">
          Análises
        </h2>
        <div className="mt-3">
          {hasMatches ? (
            <OutcomeList
              rows={job.matches.map((match) => ({
                id: match.id,
                href: `/analises/${match.id}`,
                title: match.resume_title,
                outcome: match,
                details: [outcomeText(match), formatMoment(match.created_at)],
              }))}
            />
          ) : (
            <p className="rounded-2xl border border-border bg-card p-4 leading-6 text-pretty text-muted-foreground sm:p-5">
              Nenhuma análise desta vaga. Quando um currículo é excluído, as análises feitas com ele
              também são.
            </p>
          )}
        </div>
      </section>

      <section aria-label="Texto da vaga" className="mt-8 border-y border-border py-2">
        <JobText text={job.description} />
      </section>

      <div className="mt-6">
        <Button
          ref={deleteButtonRef}
          variant="ghost"
          disabled={isAnalyzing}
          aria-describedby={isAnalyzing ? "delete-blocked" : undefined}
          onClick={() => setIsDeleting(true)}
          className="-ml-5 text-danger hover:bg-danger-bg hover:text-danger-hover"
        >
          <Trash2 aria-hidden="true" />
          Excluir vaga
        </Button>
        {isAnalyzing && (
          <p id="delete-blocked" className="text-sm leading-5 text-muted-foreground">
            Espere a análise terminar para excluir.
          </p>
        )}
      </div>

      {isEditing && (
        <EditJobDialog job={job} onSave={onRename} onClose={() => setIsEditing(false)} />
      )}
      <DeleteJobDialog
        job={job}
        open={isDeleting}
        onDelete={onDelete}
        onDeleted={onDeleted}
        onClose={() => setIsDeleting(false)}
        returnFocusRef={deleteButtonRef}
      />
    </div>
  );
}

export function JobPageSkeleton() {
  return (
    <div className="mx-auto max-w-3xl">
      <Skeleton className="mt-3 h-5 w-20" />
      <Skeleton className="mt-6 h-9 w-80 max-w-full" />
      <Skeleton className="mt-3 h-5 w-48 max-w-full" />
      <Skeleton className="mt-6 h-11 w-full rounded-full sm:w-72" />
      <Skeleton className="mt-9 mb-4 h-7 w-28" />
      <OutcomeListSkeleton label="Carregando a vaga" />
    </div>
  );
}
