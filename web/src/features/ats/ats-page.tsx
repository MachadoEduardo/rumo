import { ChevronDown, Pencil, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { BackLink } from "@/shared/components/back-link";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { ATS_PATH, type AtsResume, type FormattingIssue } from "./api";
import { AtsNotice, type Notice } from "./components/ats-notice";
import { DownloadButtons } from "./components/download-buttons";
import { ResumeSheet } from "./components/resume-sheet";
import { contactNoticeText } from "./contact-notice-text";
import { formattingNoticeText } from "./formatting-notice-text";

const layoutClasses =
  "mt-4 lg:mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-8";
const trayClasses = "-mx-2 rounded-2xl border border-border bg-surface p-2.5 sm:mx-0 sm:p-4 xl:p-8";

const changeResumeLink = <BackLink href={ATS_PATH} label="Trocar currículo" />;

type AtsPageProps = {
  resumeId: string;
  resume: AtsResume;
  resumeTitle: string | undefined;
  editHref: string;
  hasUnsavedEdits: boolean;
  formattingIssues: FormattingIssue[];
  /** The next step, after the file. */
  analyzeJobButton: ReactNode;
};

export function AtsPage({
  resumeId,
  resume,
  resumeTitle,
  editHref,
  hasUnsavedEdits,
  formattingIssues,
  analyzeJobButton,
}: AtsPageProps) {
  const notices: Notice[] = [];
  if (hasUnsavedEdits) {
    notices.push({
      message: "Há alterações que você ainda não salvou.",
      action: "Continuar a edição",
    });
  }
  if (resume.missing_contact.length > 0) notices.push(contactNoticeText(resume.missing_contact));
  if (formattingIssues.length > 0) {
    notices.push({ message: formattingNoticeText(formattingIssues) });
  }
  const formatTip = (
    <p className="text-sm leading-5 text-muted-foreground">
      A Gupy recomenda enviar em DOCX. Se a vaga pedir PDF, use o PDF.
    </p>
  );
  const editButton = (
    <Button asChild variant="outline" className="w-full">
      <Link href={editHref}>
        <Pencil aria-hidden="true" />
        Editar dados
      </Link>
    </Button>
  );

  return (
    <>
      {changeResumeLink}
      <h1 className="mt-2 text-3xl leading-10 font-extrabold">Currículo ATS</h1>
      {resumeTitle && (
        <p className="mt-1 leading-6 font-semibold [overflow-wrap:anywhere]">{resumeTitle}</p>
      )}

      <div className={layoutClasses}>
        <div>
          {notices.length > 0 && (
            <details className="group mb-3 rounded-xl bg-warning-bg text-warning lg:hidden">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
                <TriangleAlert aria-hidden="true" className="size-5" strokeWidth={1.75} />
                {notices.length === 1
                  ? "1 aviso antes de baixar"
                  : `${notices.length} avisos antes de baixar`}
                <ChevronDown
                  aria-hidden="true"
                  className="ml-auto size-5 transition-transform duration-200 group-open:rotate-180"
                  strokeWidth={1.75}
                />
              </summary>
              <div className="grid gap-3 px-3 pt-1 pb-2.5">
                {notices.map((notice) => (
                  <AtsNotice key={notice.message} {...notice} href={editHref} />
                ))}
              </div>
            </details>
          )}
          <div className="mb-3 lg:hidden">{formatTip}</div>
          <div className={trayClasses}>
            <ResumeSheet resume={resume} />
          </div>
          <p className="mt-3 text-center text-sm leading-5 text-muted-foreground">
            As quebras de página podem mudar no arquivo.
          </p>
          <div className="mt-4 grid gap-3 lg:hidden">
            {editButton}
            {analyzeJobButton}
          </div>
        </div>

        <aside aria-label="Ações e avisos" className="sticky top-8 grid gap-3 max-lg:hidden">
          <DownloadButtons resumeId={resumeId} />
          {formatTip}
          {notices.map((notice) => (
            <div
              key={notice.message}
              className="flex gap-2 rounded-xl bg-warning-bg px-3 py-2.5 text-warning"
            >
              <TriangleAlert aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
              <AtsNotice {...notice} href={editHref} />
            </div>
          ))}
          {editButton}
          {analyzeJobButton}
        </aside>
      </div>

      <div className="sticky bottom-0 z-30 -mx-5 mt-6 border-t border-border bg-background/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:mx-0 sm:px-0 lg:hidden">
        <DownloadButtons resumeId={resumeId} />
      </div>
    </>
  );
}

export function AtsPageSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">
        Carregando a prévia do currículo
      </p>
      {changeResumeLink}
      <Skeleton className="mt-2 h-10 w-56" />
      <Skeleton className="mt-2 h-5 w-72 max-w-full" />
      <div className={layoutClasses}>
        <div className={trayClasses}>
          <div className="mx-auto grid max-w-160 gap-3 bg-white px-4.5 py-6 sm:px-14 sm:py-13">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-full" />
            {["resumo", "habilidades", "experiencia", "formacao"].map((section) => (
              <div key={section} className="mt-4 grid gap-2">
                <Skeleton className="h-5 w-48 max-w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-3 max-lg:hidden">
          <Skeleton className="h-13 rounded-full" />
          <Skeleton className="h-13 rounded-full" />
        </div>
      </div>
    </>
  );
}
