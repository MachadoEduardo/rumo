"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { Button } from "@/shared/ui/button";

import { readJobDraft } from "./job-draft";
import { newMatchLink } from "./new-match-link";

function LinkButton({ resumeId, userId }: { resumeId: string; userId: string }) {
  const [{ href, label }] = useState(() => newMatchLink(resumeId, readJobDraft(userId)));

  return (
    <Button asChild variant="outline" className="w-full">
      <Link href={href}>
        {label}
        <ArrowRight aria-hidden="true" />
      </Link>
    </Button>
  );
}

export function AnalyzeJobButton({ resumeId }: { resumeId: string }) {
  const { user } = useCurrentUser();
  // It leads to pasting a job, which the demo keeps closed.
  return user && !IS_DEMO_MODE ? <LinkButton resumeId={resumeId} userId={user.id} /> : null;
}
