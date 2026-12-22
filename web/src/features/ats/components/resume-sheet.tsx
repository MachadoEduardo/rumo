import type { AtsEntry, AtsResume } from "../api";

function headingOf({ title, period }: AtsEntry): string {
  return [title, period && `(${period})`].filter(Boolean).join(" ");
}

function SheetEntry({ entry }: { entry: AtsEntry }) {
  const heading = headingOf(entry);

  return (
    <div className="mt-2">
      {heading && <p className="font-bold">{heading}</p>}
      {entry.subtitle && <p>{entry.subtitle}</p>}
      {entry.bullets.length > 0 && (
        <ul className="list-disc pl-5">
          {entry.bullets.map((bullet, index) => (
            <li key={index}>{bullet}</li>
          ))}
        </ul>
      )}
      {entry.paragraphs.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </div>
  );
}

/** The page as it will be in the file, with the font of the file instead of the app's. */
export function ResumeSheet({ resume }: { resume: AtsResume }) {
  return (
    <article
      aria-label="Prévia do currículo"
      className="mx-auto max-w-160 bg-white px-4.5 py-6 font-[Arial,'Liberation_Sans',sans-serif] text-sm leading-5.5 [overflow-wrap:anywhere] shadow-md sm:px-14 sm:py-13 lg:max-xl:px-7 lg:max-xl:py-8"
    >
      {resume.name && (
        <h2 className="font-[inherit] text-xl leading-7 font-bold tracking-normal text-navy">
          {resume.name}
        </h2>
      )}
      {resume.contact.length > 0 && <p>{resume.contact.join(" | ")}</p>}
      {resume.sections.map((section) => (
        <section key={section.title} className="mt-5 first:mt-0">
          <h3 className="border-b border-border font-[inherit] text-lg leading-6 font-bold tracking-normal text-navy">
            {section.title}
          </h3>
          {section.entries.map((entry, index) => (
            <SheetEntry key={index} entry={entry} />
          ))}
        </section>
      ))}
    </article>
  );
}
