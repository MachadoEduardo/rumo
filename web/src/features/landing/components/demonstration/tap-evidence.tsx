"use client";

import { useState } from "react";

import {
  RequirementBadge,
  requirementStatusStyles,
} from "@/shared/components/diagnosis/requirement-badge";
import { cn } from "@/shared/lib/utils";

import {
  exampleResume,
  findResumeLine,
  type Annotation,
  type DemoJob,
  type ResumeText,
} from "./demo-data";
import { HighlightedText } from "./highlighted-text";

type Excerpt = { line: ResumeText; annotations: Annotation[] };

/** One entry per resume line, since a line can support more than one conclusion. */
function groupByLine(annotations: Annotation[]): Excerpt[] {
  const excerpts: Excerpt[] = [];
  for (const annotation of annotations) {
    if (!annotation.termKey) continue;
    const line = findResumeLine(annotation.termKey);
    const excerpt = excerpts.find((item) => item.line === line);
    if (excerpt) excerpt.annotations.push(annotation);
    else excerpts.push({ line, annotations: [annotation] });
  }
  return excerpts;
}

function Conclusion({ annotation }: { annotation: Annotation }) {
  return (
    <div className={cn("rounded-xl p-4", requirementStatusStyles[annotation.status].background)}>
      <RequirementBadge status={annotation.status} />
      <p className="mt-1 font-semibold">{annotation.requirement}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">{annotation.note}</p>
    </div>
  );
}

type TappableLineProps = Excerpt & { id: string; isOpen: boolean; onToggle: () => void };

function TappableLine({ id, line, annotations, isOpen, onToggle }: TappableLineProps) {
  return (
    <li>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={onToggle}
        className="min-h-11 w-full rounded-xl border border-border p-3 text-left text-sm leading-7 transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none aria-expanded:border-primary"
      >
        <HighlightedText text={line} annotations={annotations} />
      </button>
      <div id={id} hidden={!isOpen} className="mt-2 animate-in space-y-2 duration-200 fade-in">
        {annotations.map((annotation) => (
          <Conclusion key={annotation.requirement} annotation={annotation} />
        ))}
      </div>
    </li>
  );
}

/** Small screens: the conclusion opens right under the excerpt it comes from. */
export function TapEvidence({ job }: { job: DemoJob }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const excerpts = groupByLine(job.annotations);
  const notFound = job.annotations.filter(({ termKey }) => !termKey);

  return (
    <div className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-xl font-bold">{exampleResume.name}</h3>
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
          Exemplo
        </span>
      </div>
      <p className="text-sm text-muted-foreground">Toque em um trecho do currículo.</p>

      <ul className="mt-3 space-y-3">
        {excerpts.map((excerpt, index) => (
          <TappableLine
            key={excerpt.annotations[0].requirement}
            id={`evidence-${job.id}-${index}`}
            {...excerpt}
            isOpen={openIndex === index}
            onToggle={() => setOpenIndex((open) => (open === index ? null : index))}
          />
        ))}
      </ul>

      {notFound.length > 0 && (
        <ul className="mt-4 divide-y divide-border border-t border-border">
          {notFound.map((annotation) => (
            <li key={annotation.requirement} className="py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">{annotation.requirement}</span>
                <RequirementBadge status={annotation.status} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{annotation.note}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
