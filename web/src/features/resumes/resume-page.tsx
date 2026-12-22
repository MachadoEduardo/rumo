"use client";

import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { LoadError } from "@/shared/components/load-error";
import { isMissing, isSessionExpired } from "@/shared/lib/api-client";

import { ResumeImport } from "./components/resume-import";
import { ReviewPreview } from "./components/review-preview";
import { useConfirmResume, useResume } from "./hooks/use-resumes";
import type { ResumeContent } from "./resume-content";
import { resumeReturnPath } from "./return-path";
import { keepReview, type KeptReview, keptReviewOf } from "./review/kept-reviews";
import { ReviewPage } from "./review/review-page";
import { forgetSentResume, wasJustSent } from "./sent-resume";

export function ResumePageSkeleton() {
  return (
    <div className="mx-auto max-w-3xl">
      <p role="status" className="sr-only">
        Carregando o currículo
      </p>
      <ReviewPreview isReading />
    </div>
  );
}

type ResumePageProps = {
  resumeId: string;
  /** The section the person came from, which gets them back after saving. */
  returnPath: string | null;
  /** Takes the place of the save bar once the data is confirmed. */
  confirmedBar: ReactNode;
};

export function ResumePage({ resumeId, returnPath, confirmedBar }: ResumePageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isReturning, startReturning] = useTransition();
  const query = useResume(resumeId);
  const confirming = useConfirmResume(resumeId);
  const [hasFollowedImport, setHasFollowedImport] = useState(() => wasJustSent(resumeId));
  const [wantsReview, setWantsReview] = useState(false);
  const resume = query.data;
  useEffect(forgetSentResume, []);
  const keepUnsaved = useCallback((review: KeptReview) => keepReview(resumeId, review), [resumeId]);

  // Whoever watched the import stays on it until asking for the review.
  // A copy kept from an earlier visit may be out of date, so it does not count.
  if (resume?.status === "importing" && !query.isFetching && !hasFollowedImport) {
    setHasFollowedImport(true);
  }

  if (isMissing(query.error)) {
    return (
      <GuidedEmptyState
        dumoState="error"
        title="Não encontramos esse currículo"
        description="Ele pode ter sido excluído, ou o endereço está incompleto."
        action={{ label: "Ver meus currículos", href: "/curriculos" }}
      />
    );
  }
  if (query.isPending || (!resume && isSessionExpired(query.error))) return <ResumePageSkeleton />;
  if (!resume) {
    return (
      <LoadError
        title="Não foi possível carregar o currículo"
        onRetry={() => void query.refetch()}
        isRetrying={query.isRefetching}
      />
    );
  }

  const isRead = resume.status === "ready_for_review" || resume.status === "confirmed";
  const content = resume.confirmed_content ?? resume.extraction;
  const afterSaveHref = resumeReturnPath(returnPath, resumeId);
  const isConfirmed = resume.status === "confirmed";
  const returnHref = isConfirmed ? afterSaveHref : returnPath;
  const back = returnHref
    ? { href: returnHref, label: "Voltar" }
    : { href: "/curriculos", label: "Meus currículos" };

  async function openReview() {
    setWantsReview(true);
    if (isRead) return;
    const { error } = await query.refetch();
    if (error) {
      setWantsReview(false);
      toast.error(error.message);
    }
  }

  async function save(reviewed: ResumeContent): Promise<ResumeContent> {
    const saved = await confirming.mutateAsync(reviewed);
    // Whoever left while it was being saved is not pulled back.
    if (afterSaveHref && window.location.pathname === pathname) {
      startReturning(() => router.replace(afterSaveHref));
    }
    return saved.confirmed_content ?? reviewed;
  }

  if (!isRead || !content || (hasFollowedImport && !wantsReview)) {
    return (
      <ResumeImport
        resume={resume}
        onReview={() => void openReview()}
        back={back}
        returnPath={returnPath}
      />
    );
  }
  return (
    <ReviewPage
      title={resume.title}
      content={content}
      isConfirmed={isConfirmed}
      save={save}
      isLeaving={isReturning}
      back={back}
      keptReview={keptReviewOf(resumeId)}
      onUnsavedChange={keepUnsaved}
      focusTitle={wantsReview}
      confirmedBar={confirmedBar}
    />
  );
}
