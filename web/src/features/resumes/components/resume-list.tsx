import { FileText } from "lucide-react";
import Link from "next/link";

import { Skeleton } from "@/shared/ui/skeleton";

import type { ResumeSummary } from "../api";
import { resumeFileDetails } from "../resume-status";
import { ResumeMenu } from "./resume-menu";
import { ResumeStatusText } from "./resume-status-text";

type ResumeListProps = {
  resumes: ResumeSummary[];
  /** Without it the items have no menu. */
  onDelete?: (resume: ResumeSummary, menuButton: HTMLElement | null) => void;
};

export function ResumeList({ resumes, onDelete }: ResumeListProps) {
  return (
    <ul className="grid gap-3">
      {resumes.map((resume) => (
        <li
          key={resume.id}
          className="relative flex items-start gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-brand-200 hover:bg-brand-50/40 sm:items-center sm:p-5"
        >
          <span
            aria-hidden="true"
            className="hidden size-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-primary sm:flex"
          >
            <FileText className="size-6" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div className="min-w-0">
              {/* The link covers the whole card; the menu stays above it. */}
              <Link
                href={`/curriculos/${resume.id}`}
                className="line-clamp-2 text-lg leading-6 font-semibold [overflow-wrap:anywhere] outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/40"
              >
                {resume.title}
              </Link>
              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                {resumeFileDetails(resume)}
              </p>
            </div>
            <div className="mt-3 shrink-0 sm:mt-0">
              <ResumeStatusText status={resume.status} />
            </div>
          </div>
          {onDelete && (
            <ResumeMenu resume={resume} onDelete={(button) => onDelete(resume, button)} />
          )}
        </li>
      ))}
    </ul>
  );
}

export function ResumeListSkeleton() {
  return (
    <div role="status" aria-label="Carregando seus currículos" className="grid gap-3">
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5"
        >
          <Skeleton className="hidden size-12 rounded-xl sm:block" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-48 max-w-full" />
            <Skeleton className="h-5 w-40 max-w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
