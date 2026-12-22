import type { Metadata } from "next";
import { Suspense } from "react";

import { AnalyzeJobBar } from "@/features/matching/new-match/analyze-job-bar";
import { ResumePage, ResumePageSkeleton } from "@/features/resumes/resume-page";
import { returnPathFrom } from "@/features/resumes/return-path";
import { FreshVisit } from "@/shared/components/fresh-visit";

export const metadata: Metadata = { title: "Currículo | Rumo" };

export default function Page({ params, searchParams }: PageProps<"/curriculos/[id]">) {
  return (
    <Suspense fallback={<ResumePageSkeleton />}>
      {Promise.all([params, searchParams]).then(([{ id }, query]) => (
        <FreshVisit key={id}>
          <ResumePage
            resumeId={id}
            returnPath={returnPathFrom(query)}
            confirmedBar={<AnalyzeJobBar resumeId={id} />}
          />
        </FreshVisit>
      ))}
    </Suspense>
  );
}
