import type { Metadata } from "next";

import { FreshVisit } from "@/features/resumes/components/fresh-visit";
import { ResumesPage } from "@/features/resumes/resumes-page";

export const metadata: Metadata = { title: "Meus currículos | Rumo" };

export default function Page() {
  return (
    <FreshVisit>
      <ResumesPage />
    </FreshVisit>
  );
}
