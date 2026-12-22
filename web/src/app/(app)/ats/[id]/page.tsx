import type { Metadata } from "next";
import { Suspense } from "react";

import { AtsPageSkeleton } from "@/features/ats/ats-page";
import { AtsScreen } from "@/features/ats/ats-screen";
import { AnalyzeJobButton } from "@/features/matching/new-match/analyze-job-button";
import { FreshVisit } from "@/shared/components/fresh-visit";

export const metadata: Metadata = { title: "Currículo ATS | Rumo" };

export default function Page({ params }: PageProps<"/ats/[id]">) {
  return (
    <Suspense fallback={<AtsPageSkeleton />}>
      {params.then(({ id }) => (
        <FreshVisit key={id}>
          <AtsScreen resumeId={id} analyzeJobButton={<AnalyzeJobButton resumeId={id} />} />
        </FreshVisit>
      ))}
    </Suspense>
  );
}
