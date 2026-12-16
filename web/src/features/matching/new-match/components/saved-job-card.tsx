import { JobText } from "../../components/job-text";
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
        <div className="mt-2 border-t border-border">
          <JobText text={job.description} />
        </div>
      </div>
    </section>
  );
}
