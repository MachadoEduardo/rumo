import Link from "next/link";

import { Skeleton } from "@/shared/ui/skeleton";

import type { MatchOutcome } from "../match-summary";
import { OutcomeTile } from "./outcome-tile";

export type OutcomeRow = {
  id: string;
  href: string;
  title: string;
  outcome: MatchOutcome | null;
  /** Lines under the title, from the most to the least important. */
  details: (string | null)[];
};

export function OutcomeList({ rows }: { rows: OutcomeRow[] }) {
  return (
    <ul className="grid gap-3">
      {rows.map(({ id, href, title, outcome, details }) => (
        <li
          key={id}
          className="relative flex items-start gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-brand-200 hover:bg-brand-50/40 sm:p-5"
        >
          <OutcomeTile outcome={outcome} />
          <div className="min-w-0 flex-1">
            {/* The link covers the whole card. */}
            <Link
              href={href}
              className="line-clamp-2 text-lg leading-6 font-semibold [overflow-wrap:anywhere] outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/40"
            >
              {title}
            </Link>
            {details.filter(Boolean).map((detail) => (
              <p
                key={detail}
                className="mt-1 text-sm leading-5 [overflow-wrap:anywhere] text-muted-foreground"
              >
                {detail}
              </p>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function OutcomeListSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="grid gap-3">
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <Skeleton className="size-14 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-56 max-w-full" />
            <Skeleton className="h-5 w-40 max-w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
