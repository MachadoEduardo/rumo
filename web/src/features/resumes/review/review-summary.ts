import type { ResumeContent } from "../resume-content";

const listFormat = new Intl.ListFormat("pt-BR", { type: "conjunction" });

export function countOf(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function foundSummary(content: ResumeContent): string {
  const found = [
    { count: content.experiences.length, singular: "experiência", plural: "experiências" },
    { count: content.projects.length, singular: "projeto", plural: "projetos" },
    { count: content.education.length, singular: "formação", plural: "formações" },
    { count: content.skills.length, singular: "competência", plural: "competências" },
  ]
    .filter(({ count }) => count > 0)
    .map(({ count, singular, plural }) => countOf(count, singular, plural));

  if (found.length === 0) {
    return "Encontramos poucos dados neste arquivo. Adicione abaixo o que faltar.";
  }
  return `Encontramos ${listFormat.format(found)}.`;
}
