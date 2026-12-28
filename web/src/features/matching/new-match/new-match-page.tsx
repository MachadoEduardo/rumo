"use client";

import { useMutation } from "@tanstack/react-query";
import { type FormEvent, useEffect, useRef, useState } from "react";

import type { ResumeOption } from "@/features/resumes/resume-choice";
import { BackLink } from "@/shared/components/back-link";
import { LoadingButton } from "@/shared/components/loading-button";
import { Notice } from "@/shared/components/notice";
import { PageTitle } from "@/shared/components/page-title";
import { FollowLink } from "@/shared/executions/components/follow-link";

import { JobDescriptionField } from "./components/job-description-field";
import { ResumePicker } from "./components/resume-picker";
import { SavedJobCard } from "./components/saved-job-card";
import { isTooLong, jobDescriptionProblem } from "./job-description";
import type { NewMatch, SavedJob } from "./new-match";

type NewMatchPageProps = {
  /** Confirmed ones, from the newest to the oldest. At least one. */
  resumes: ResumeOption[];
  unconfirmedCount: number;
  initialResumeId?: string;
  initialDescription?: string;
  /** Coming from the page of a job, whose text is already saved. */
  savedJob?: SavedJob;
  /** Back with a resume in the middle of the analysis. */
  isContinuing?: boolean;
  /** Settles when the analysis was created and the next screen is on its way. */
  analyze: (match: NewMatch) => Promise<unknown>;
  /** Leaves to the upload, with the text kept for the way back. */
  onSendAnother: (description: string) => void;
  back: { href: string; label: string };
  resumesHref: string;
};

export function NewMatchPage({
  resumes,
  unconfirmedCount,
  initialResumeId = resumes[0].id,
  initialDescription = "",
  savedJob,
  isContinuing = false,
  analyze,
  onSendAnother,
  back,
  resumesHref,
}: NewMatchPageProps) {
  const [resumeId, setResumeId] = useState(initialResumeId);
  const [description, setDescription] = useState(initialDescription);
  const [problem, setProblem] = useState<string | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const creating = useMutation({ mutationFn: analyze });
  const isCreating = creating.isPending || creating.isSuccess;

  // The message pushes the button down, out of small screens.
  useEffect(() => {
    if (creating.isError) submitRef.current?.scrollIntoView({ block: "nearest" });
  }, [creating.isError]);

  function changeDescription(text: string) {
    setDescription(text);
    // Too long shows at once, next to the counter. Too short waits for the button.
    setProblem(isTooLong(text) ? jobDescriptionProblem(text) : null);
    creating.reset();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (isCreating) return;
    const found = savedJob ? null : jobDescriptionProblem(description);
    setProblem(found);
    if (found) {
      descriptionRef.current?.focus();
      return;
    }
    creating.mutate({ resumeId, description });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <BackLink {...back} />

      <PageTitle className="mt-2">Nova análise</PageTitle>
      <p className="mt-2 text-lg leading-7 text-pretty text-muted-foreground">
        {savedJob
          ? "Escolha com qual currículo comparar esta vaga."
          : "Escolha um currículo e cole a vaga. O resultado mostra o que o currículo atende e o que falta."}
      </p>

      {isContinuing && (
        <Notice tone="success" role="status" className="mt-4">
          O currículo já está escolhido e o texto da vaga continua aqui.
        </Notice>
      )}

      <form onSubmit={submit} noValidate className="mt-6 grid gap-8">
        {savedJob && <SavedJobCard job={savedJob} />}

        <ResumePicker
          resumes={resumes}
          selectedId={resumeId}
          onSelect={setResumeId}
          unconfirmedCount={unconfirmedCount}
          resumesHref={resumesHref}
          onSendAnother={() => onSendAnother(description)}
        />

        {!savedJob && (
          <JobDescriptionField
            ref={descriptionRef}
            value={description}
            onChange={changeDescription}
            error={problem}
            isReadOnly={isCreating}
          />
        )}

        <div>
          {creating.isError && (
            <Notice tone="danger" role="alert" className="mb-4">
              {creating.error.message}
              <FollowLink error={creating.error} />
            </Notice>
          )}
          <LoadingButton
            ref={submitRef}
            type="submit"
            size="lg"
            isPending={isCreating}
            className="w-full scroll-mb-6 aria-disabled:opacity-80 sm:w-auto"
          >
            {isCreating ? "Enviando a vaga..." : "Analisar vaga"}
          </LoadingButton>
        </div>
      </form>
    </div>
  );
}
