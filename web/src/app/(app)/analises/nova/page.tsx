import type { Metadata } from "next";
import { Suspense } from "react";

import { NewMatchScreen, NewMatchSkeleton } from "@/features/matching/new-match/new-match-screen";
import { DemoClosed } from "@/shared/components/demo-closed";
import { FreshVisit } from "@/shared/components/fresh-visit";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";

export const metadata: Metadata = { title: "Nova análise" };

function textParam(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default function Page({ searchParams }: PageProps<"/analises/nova">) {
  return (
    <Suspense fallback={<NewMatchSkeleton />}>
      {searchParams.then(({ curriculo, vaga }) =>
        // Only the saved job can be analyzed in the demo, not a pasted one.
        IS_DEMO_MODE && !textParam(vaga) ? (
          <DemoClosed
            title="Colar outra vaga fica fechado"
            description="A análise de exemplo está no painel. Na página da vaga, dá para analisar o mesmo currículo de novo."
          />
        ) : (
          <FreshVisit key={`${curriculo}-${vaga}`}>
            <NewMatchScreen resumeId={textParam(curriculo)} jobId={textParam(vaga)} />
          </FreshVisit>
        ),
      )}
    </Suspense>
  );
}
