import { requirementStatusStyles } from "@/shared/components/diagnosis/requirement-badge";
import { cn } from "@/shared/lib/utils";

import type { NumberedAnnotation, ResumeText } from "./demo-data";

type HighlightedTextProps = {
  text: ResumeText;
  /** Only the terms of these annotations are marked. */
  annotations: NumberedAnnotation[];
};

export function HighlightedText({ text, annotations }: HighlightedTextProps) {
  return text.map((part, index) => {
    if (typeof part === "string") return part;

    const annotation = annotations.find((item) => item.termKey === part.key);
    if (!annotation) return part.text;

    const style = requirementStatusStyles[annotation.status];
    return (
      <mark key={index} className={cn("rounded px-1 font-medium", style.background, style.text)}>
        {part.text}
        {annotation.marker && (
          <span
            className={cn(
              "ml-1 inline-flex size-4 items-center justify-center rounded-full align-[1px] text-[10px] leading-none font-bold text-white",
              style.solid,
            )}
          >
            {annotation.marker}
          </span>
        )}
      </mark>
    );
  });
}
