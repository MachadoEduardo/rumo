import type { Metadata } from "next";
import { Suspense } from "react";

import { NewResumePage } from "@/features/resumes/new-resume-page";
import { returnPathFrom } from "@/features/resumes/return-path";
import { UploadPageSkeleton } from "@/features/resumes/upload-page";
import { DemoClosed } from "@/shared/components/demo-closed";
import { FreshVisit } from "@/shared/components/fresh-visit";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";

export const metadata: Metadata = { title: "Enviar currículo" };

export default function Page({ searchParams }: PageProps<"/curriculos/novo">) {
  if (IS_DEMO_MODE) {
    return (
      <DemoClosed
        title="O envio de currículo fica fechado"
        description="A demonstração usa um currículo fictício, que já vem pronto."
      />
    );
  }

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
