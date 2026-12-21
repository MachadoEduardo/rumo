import type { Metadata } from "next";
import { Suspense } from "react";

import { MatchScreen, MatchSkeleton } from "@/features/matching/progress/match-screen";
import { FreshVisit } from "@/shared/components/fresh-visit";

export const metadata: Metadata = { title: "Análise | Rumo" };

export default function Page({ params }: PageProps<"/analises/[id]">) {
  return (
    <Suspense fallback={<MatchSkeleton />}>
      {params.then(({ id }) => (
        <FreshVisit key={id}>
          <MatchScreen matchId={id} />
        </FreshVisit>
      ))}
    </Suspense>
  );
}
