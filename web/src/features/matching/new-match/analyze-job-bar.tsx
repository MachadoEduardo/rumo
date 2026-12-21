"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";

import { ConfirmedResumeBar } from "./components/confirmed-resume-bar";
import { readJobDraft } from "./job-draft";

function Bar({ resumeId, userId }: { resumeId: string; userId: string }) {
  const router = useRouter();
  const [draft] = useState(() => readJobDraft(userId));
  const query = new URLSearchParams({ curriculo: resumeId });
  if (draft?.jobId) query.set("vaga", draft.jobId);

  return (
    <ConfirmedResumeBar
      hasDraft={draft !== null}
      onContinue={() => router.push(`/analises/nova?${query}`)}
    />
  );
}

export function AnalyzeJobBar({ resumeId }: { resumeId: string }) {
  const { user } = useCurrentUser();
  return user ? <Bar resumeId={resumeId} userId={user.id} /> : null;
}
