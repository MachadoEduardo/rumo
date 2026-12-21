import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import { RequirementBadge } from "@/shared/components/diagnosis/requirement-badge";

import { demoJobs, exampleResume, findResumeLine } from "../demonstration/demo-data";
import { HighlightedText } from "../demonstration/highlighted-text";

const annotation = demoJobs[0].annotations[0];

export function ProofCard() {
  const line = findResumeLine(annotation.termKey!);

  return (
    <figure className="relative mx-auto mt-10 w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6 lg:mt-0">
      <figcaption className="sr-only">Exemplo de diagnóstico com dados fictícios</figcaption>
      <AnimatedDumo className="absolute -top-16 left-0 z-10 w-24 sm:w-28" />

      <div className="flex items-start justify-between gap-4">
        <p className="text-sm text-muted-foreground">No currículo de {exampleResume.name}</p>
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
          Exemplo
        </span>
      </div>
      <p className="mt-2 text-lg leading-8">
        <HighlightedText text={line} annotations={[annotation]} />
      </p>

      <div className="mt-4 rounded-xl bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-heading text-lg leading-6 font-bold">{annotation.requirement}</p>
          <RequirementBadge status={annotation.status} />
        </div>
        <p className="mt-1.5 text-sm leading-5 text-muted-foreground">{annotation.note}</p>
      </div>
    </figure>
  );
}
