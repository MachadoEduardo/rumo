import { cn } from "@/shared/lib/utils";

import { requirementStatusStyles } from "../requirement-badge";
import { exampleResume, type NumberedAnnotation, type ResumeText } from "./demo-data";

type ResumeMockupProps = {
  annotations: NumberedAnnotation[];
};

function ResumeSectionTitle({ children }: { children: string }) {
  return (
    <h4 className="mt-5 text-xs font-semibold tracking-wider text-brand-700 uppercase">
      {children}
    </h4>
  );
}

export function ResumeMockup({ annotations }: ResumeMockupProps) {
  function renderText(text: ResumeText) {
    return text.map((part, index) => {
      if (typeof part === "string") return part;

      const annotation = annotations.find((item) => item.termKey === part.key);
      if (!annotation?.marker) return part.text;

      const style = requirementStatusStyles[annotation.status];
      return (
        <mark
          key={index}
          className={cn("rounded px-1 font-medium", style.background, style.text)}
        >
          {part.text}
          <span
            className={cn(
              "ml-1 inline-flex size-4 items-center justify-center rounded-full align-[1px] text-[10px] leading-none font-bold text-white",
              style.solid,
            )}
          >
            {annotation.marker}
          </span>
        </mark>
      );
    });
  }

  const { name, headline, summary, experience, skills } = exampleResume;

  return (
    <article className="relative rounded-2xl border border-border bg-card p-6 leading-6 shadow-[0_24px_48px_-24px_rgb(29_78_216/0.35)]">
      <span className="absolute top-4 right-4 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
        Exemplo
      </span>
      <h3 className="text-xl font-bold">{name}</h3>
      <p className="font-medium text-brand-700">{headline}</p>

      <ResumeSectionTitle>Resumo</ResumeSectionTitle>
      <p className="mt-1.5 text-sm leading-7">{renderText(summary)}</p>

      <ResumeSectionTitle>Experiência</ResumeSectionTitle>
      <p className="mt-1.5 text-sm font-semibold">
        {experience.role} · {experience.company}
        <span className="font-normal text-muted-foreground"> · {experience.period}</span>
      </p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-7">
        {experience.bullets.map((bullet, index) => (
          <li key={index}>{renderText(bullet)}</li>
        ))}
      </ul>

      <ResumeSectionTitle>Habilidades</ResumeSectionTitle>
      <p className="mt-1.5 text-sm">{skills}</p>
    </article>
  );
}
