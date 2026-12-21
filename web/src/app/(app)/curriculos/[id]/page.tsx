import type { Metadata } from "next";
import { Suspense } from "react";

import { AnalyzeJobBar } from "@/features/matching/new-match/analyze-job-bar";
import { ResumePage, ResumePageSkeleton } from "@/features/resumes/resume-page";
import { FreshVisit } from "@/shared/components/fresh-visit";

export const metadata: Metadata = { title: "Currículo | Rumo" };

export default function Page({ params }: PageProps<"/curriculos/[id]">) {
  return (
    <Suspense fallback={<ResumePageSkeleton />}>
      {params.then(({ id }) => (
        <FreshVisit key={id}>
          <ResumePage resumeId={id} confirmedBar={<AnalyzeJobBar resumeId={id} />} />
        </FreshVisit>
      ))}
    </Suspense>
  );
}
