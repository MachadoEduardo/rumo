import { ChevronDown } from "lucide-react";

import type { SavedJob } from "../new-match";

export function SavedJobCard({ job }: { job: SavedJob }) {
  return (
    <section aria-labelledby="job-title">
      <h2 id="job-title" className="text-xl leading-7 font-bold">
        Vaga
      </h2>
      <div className="mt-3 rounded-xl border border-border bg-card px-4 pt-3">
        <p className="leading-6 font-semibold [overflow-wrap:anywhere]">
          {job.title ?? "Vaga sem cargo informado"}
        </p>
        {job.company && <p className="text-sm leading-5 text-muted-foreground">{job.company}</p>}
        <details className="group mt-2 border-t border-border">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg font-medium text-brand-700 outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
            Ver o texto da vaga
            <ChevronDown
              aria-hidden="true"
              className="size-5 transition-transform duration-200 group-open:rotate-180"
              strokeWidth={1.75}
            />
          </summary>
          <p className="pb-4 leading-6 [overflow-wrap:anywhere] whitespace-pre-line">
            {job.description}
          </p>
        </details>
      </div>
    </section>
  );
}
