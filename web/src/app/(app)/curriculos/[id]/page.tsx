import type { Metadata } from "next";
import { Suspense } from "react";

import { FreshVisit } from "@/features/resumes/components/fresh-visit";
import { ResumePage, ResumePageSkeleton } from "@/features/resumes/resume-page";

export const metadata: Metadata = { title: "Currículo | Rumo" };

export default function Page({ params }: PageProps<"/curriculos/[id]">) {
  return (
    <Suspense fallback={<ResumePageSkeleton />}>
      {params.then(({ id }) => (
        <FreshVisit key={id}>
          <ResumePage resumeId={id} />
        </FreshVisit>
      ))}
    </Suspense>
  );
}
