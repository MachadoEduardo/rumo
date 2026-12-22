"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";

import { ConfirmedResumeBar } from "./components/confirmed-resume-bar";
import { readJobDraft } from "./job-draft";
import { newMatchLink } from "./new-match-link";

function Bar({ resumeId, userId }: { resumeId: string; userId: string }) {
  const router = useRouter();
  const [{ href, label }] = useState(() => newMatchLink(resumeId, readJobDraft(userId)));

  return <ConfirmedResumeBar continueLabel={label} onContinue={() => router.push(href)} />;
}

export function AnalyzeJobBar({ resumeId }: { resumeId: string }) {
  const { user } = useCurrentUser();
  return user ? <Bar resumeId={resumeId} userId={user.id} /> : null;
}
