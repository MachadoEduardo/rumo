"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";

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
  // It leads to pasting a job, which the demo keeps closed.
  return user && !IS_DEMO_MODE ? <Bar resumeId={resumeId} userId={user.id} /> : null;
}
