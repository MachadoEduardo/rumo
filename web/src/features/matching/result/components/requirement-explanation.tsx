import { CircleHelp } from "lucide-react";

import type { MatchItem } from "../../match-result";
import { timeText, uncertainTexts } from "../result-text";

export function RequirementExplanation({ item }: { item: MatchItem }) {
  return (
    <div className="mt-2 space-y-3">
      <p className="leading-6 text-pretty">{timeText(item) ?? item.reason}</p>

      {item.evidence.map(({ source, quote }) => (
        <figure key={source + quote} className="border-l-2 border-brand-200 pl-3">
          <blockquote className="leading-6 [overflow-wrap:anywhere]">“{quote}”</blockquote>
          <figcaption className="mt-0.5 text-sm leading-5 text-muted-foreground">
            {source}
          </figcaption>
        </figure>
      ))}

      {uncertainTexts(item).map((text) => (
        <p
          key={text}
          className="flex items-start gap-2 rounded-lg bg-warning-bg px-3 py-2 text-sm leading-5 font-medium text-warning"
        >
          <CircleHelp aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
          {text}
        </p>
      ))}
    </div>
  );
}
