import type { Metadata } from "next";
import { Suspense } from "react";

import { NewResumePage } from "@/features/resumes/new-resume-page";
import { returnPathFrom } from "@/features/resumes/return-path";
import { UploadPageSkeleton } from "@/features/resumes/upload-page";
import { FreshVisit } from "@/shared/components/fresh-visit";

export const metadata: Metadata = { title: "Enviar currículo | Rumo" };

export default function Page({ searchParams }: PageProps<"/curriculos/novo">) {
  return (
    <Suspense fallback={<UploadPageSkeleton />}>
      {searchParams.then((query) => (
        <FreshVisit>
          <NewResumePage returnPath={returnPathFrom(query)} />
        </FreshVisit>
      ))}
    </Suspense>
  );
}
