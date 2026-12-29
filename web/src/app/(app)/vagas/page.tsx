import type { Metadata } from "next";

import { JobsScreen } from "@/features/matching/jobs/jobs-screen";
import { FreshVisit } from "@/shared/components/fresh-visit";

export const metadata: Metadata = { title: "Minhas vagas" };

export default function Page() {
  return (
    <FreshVisit>
      <JobsScreen />
    </FreshVisit>
  );
}
