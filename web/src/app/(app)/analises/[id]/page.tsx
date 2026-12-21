import type { Metadata } from "next";
import { Suspense } from "react";

import { MatchScreen } from "@/features/matching/match-screen";
import { ResultSkeleton } from "@/features/matching/result/components/result-skeleton";
import { FreshVisit } from "@/shared/components/fresh-visit";

export const metadata: Metadata = { title: "Análise | Rumo" };

export default function Page({ params }: PageProps<"/analises/[id]">) {
  return (
    <Suspense fallback={<ResultSkeleton />}>
      {params.then(({ id }) => (
        <FreshVisit key={id}>
          <MatchScreen matchId={id} />
        </FreshVisit>
      ))}
    </Suspense>
  );
}
