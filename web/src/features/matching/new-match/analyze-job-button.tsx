"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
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
  return user ? <LinkButton resumeId={resumeId} userId={user.id} /> : null;
}
