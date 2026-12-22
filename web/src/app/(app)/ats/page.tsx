import type { Metadata } from "next";

import { AtsChoiceScreen } from "@/features/ats/ats-choice-screen";
import { FreshVisit } from "@/shared/components/fresh-visit";

export const metadata: Metadata = { title: "Currículo ATS | Rumo" };

export default function Page() {
  return (
    <FreshVisit>
      <AtsChoiceScreen />
    </FreshVisit>
  );
}
