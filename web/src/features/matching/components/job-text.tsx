import { ChevronDown } from "lucide-react";

export function JobText({ text }: { text: string }) {
  return (
    <details className="group">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg font-medium text-brand-700 outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
        Ver o texto da vaga
        <ChevronDown
          aria-hidden="true"
          className="size-5 transition-transform duration-200 group-open:rotate-180"
          strokeWidth={1.75}
        />
      </summary>
      <p className="pb-4 leading-6 [overflow-wrap:anywhere] whitespace-pre-line">{text}</p>
    </details>
  );
}
