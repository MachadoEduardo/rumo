import type { Metadata } from "next";
import { Suspense } from "react";

import { JobPageSkeleton } from "@/features/matching/jobs/job-page";
import { JobScreen } from "@/features/matching/jobs/job-screen";
import { FreshVisit } from "@/shared/components/fresh-visit";

export const metadata: Metadata = { title: "Vaga | Rumo" };

export default function Page({ params }: PageProps<"/vagas/[id]">) {
  return (
    <Suspense fallback={<JobPageSkeleton />}>
      {params.then(({ id }) => (
        <FreshVisit key={id}>
          <JobScreen jobId={id} />
        </FreshVisit>
      ))}
    </Suspense>
  );
}
