import { exampleResume, type NumberedAnnotation } from "./demo-data";
import { HighlightedText } from "./highlighted-text";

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
  const { name, headline, summary, experience, skills } = exampleResume;

  return (
    <article className="relative rounded-2xl border border-border bg-card p-6 leading-6 shadow-card">
      <span className="absolute top-4 right-4 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
        Exemplo
      </span>
      <h3 className="text-xl font-bold">{name}</h3>
      <p className="font-medium text-brand-700">{headline}</p>

      <ResumeSectionTitle>Resumo</ResumeSectionTitle>
      <p className="mt-1.5 text-sm leading-7">
        <HighlightedText text={summary} annotations={annotations} />
      </p>

      <ResumeSectionTitle>Experiência</ResumeSectionTitle>
      <p className="mt-1.5 text-sm font-semibold">
        {experience.role} · {experience.company}
        <span className="font-normal text-muted-foreground"> · {experience.period}</span>
      </p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-7">
        {experience.bullets.map((bullet, index) => (
          <li key={index}>
            <HighlightedText text={bullet} annotations={annotations} />
          </li>
        ))}
      </ul>

      <ResumeSectionTitle>Habilidades</ResumeSectionTitle>
      <p className="mt-1.5 text-sm">{skills}</p>
    </article>
  );
}
