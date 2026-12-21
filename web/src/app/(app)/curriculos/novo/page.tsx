import type { Metadata } from "next";

import { FreshVisit } from "@/shared/components/fresh-visit";
import { NewResumePage } from "@/features/resumes/new-resume-page";

export const metadata: Metadata = { title: "Enviar currículo | Rumo" };

export default function Page() {
  return (
    <FreshVisit>
      <NewResumePage />
    </FreshVisit>
  );
}
