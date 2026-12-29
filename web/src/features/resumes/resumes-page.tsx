"use client";

import { Upload } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { DemoRestart } from "@/features/auth/components/demo-restart";
import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { LoadError } from "@/shared/components/load-error";
import { PageTitle } from "@/shared/components/page-title";
import { isSessionExpired } from "@/shared/lib/api-client";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { Button } from "@/shared/ui/button";

import type { ResumeSummary } from "./api";
import { DeleteResumeDialog } from "./components/delete-resume-dialog";
import { ResumeList, ResumeListSkeleton } from "./components/resume-list";
import { useResumes } from "./hooks/use-resumes";

export function ResumesPage() {
  const query = useResumes();
  const [selected, setSelected] = useState<ResumeSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const resumes = query.data;

  if (query.isError && !resumes && !isSessionExpired(query.error)) {
    return (
      <LoadError
        title="Não foi possível carregar seus currículos"
        onRetry={() => void query.refetch()}
        isRetrying={query.isRefetching}
      />
    );
  }

  function askToDelete(resume: ResumeSummary, menuButton: HTMLElement | null) {
    returnFocusRef.current = menuButton;
    setSelected(resume);
    setIsDeleting(true);
  }

  function handleDeleted() {
    // The menu button went away with the resume.
    returnFocusRef.current = titleRef.current;
    setIsDeleting(false);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageTitle ref={titleRef} tabIndex={-1}>
          Meus currículos
        </PageTitle>
        {!IS_DEMO_MODE && resumes && resumes.length > 0 && (
          <Button asChild className="w-full sm:w-auto">
            <Link href="/curriculos/novo">
              <Upload aria-hidden="true" />
              Enviar currículo
            </Link>
          </Button>
        )}
      </div>

      <div className="mt-6">
        {!resumes && <ResumeListSkeleton />}
        {resumes && resumes.length > 0 && <ResumeList resumes={resumes} onDelete={askToDelete} />}
        {resumes?.length === 0 && IS_DEMO_MODE && (
          <DemoRestart title="O currículo de exemplo foi excluído" />
        )}
        {resumes?.length === 0 && !IS_DEMO_MODE && (
          <GuidedEmptyState
            title="Nenhum currículo por aqui"
            description="Envie um PDF ou DOCX. O Rumo organiza os dados em seções para você conferir."
            action={{ label: "Enviar currículo", href: "/curriculos/novo" }}
          />
        )}
      </div>

      {selected && (
        <DeleteResumeDialog
          key={selected.id}
          resume={selected}
          open={isDeleting}
          onClose={() => setIsDeleting(false)}
          onDeleted={handleDeleted}
          returnFocusRef={returnFocusRef}
        />
      )}
    </div>
  );
}
