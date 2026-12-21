import type { Metadata } from "next";
import { Suspense } from "react";

import { NewMatchScreen, NewMatchSkeleton } from "@/features/matching/new-match/new-match-screen";
import { FreshVisit } from "@/shared/components/fresh-visit";

export const metadata: Metadata = { title: "Nova análise | Rumo" };

function textParam(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default function Page({ searchParams }: PageProps<"/analises/nova">) {
  return (
    <Suspense fallback={<NewMatchSkeleton />}>
      {searchParams.then(({ curriculo, vaga }) => (
        <FreshVisit key={`${curriculo}-${vaga}`}>
          <NewMatchScreen resumeId={textParam(curriculo)} jobId={textParam(vaga)} />
        </FreshVisit>
      ))}
    </Suspense>
  );
}
