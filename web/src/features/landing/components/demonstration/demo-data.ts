import type { RequirementStatus } from "@/shared/components/diagnosis/requirement-badge";
import type { ScoreBand } from "@/shared/components/diagnosis/score-ring";

export type ResumeTermKey = "summary-powerbi" | "summary-area" | "exp-sql" | "exp-python";

export type ResumeText = (string | { key: ResumeTermKey; text: string })[];

export const exampleResume = {
  name: "Ana Ribeiro",
  headline: "Analista de Dados",
  summary: [
    "Analista de dados com 4 anos em varejo, com foco em SQL e ",
    { key: "summary-powerbi", text: "Power BI" },
    " para a ",
    { key: "summary-area", text: "área comercial" },
    ".",
  ] satisfies ResumeText,
  experience: {
    role: "Analista de Dados",
    company: "Loja Exemplo",
    period: "2022 até hoje",
    bullets: [
      ["Criei ", { key: "exp-sql", text: "consultas em SQL" }, " para 12 painéis de vendas."],
      ["Automatizei 8 relatórios semanais com ", { key: "exp-python", text: "Python" }, "."],
    ] satisfies ResumeText[],
  },
  skills: "SQL · Power BI · Python · Excel",
};

export type Annotation = {
  requirement: string;
  status: RequirementStatus;
  note: string;
  termKey?: ResumeTermKey;
};

export type DemoJob = {
  id: string;
  title: string;
  score: number;
  band: ScoreBand;
  scoreLabel: string;
  annotations: Annotation[];
};

export const demoJobs: DemoJob[] = [
  {
    id: "analista",
    title: "Analista de Dados",
    score: 88,
    band: "good",
    scoreLabel: "Boa aderência",
    annotations: [
      {
        requirement: "SQL avançado",
        status: "met",
        note: "Consultas para 12 painéis de vendas comprovam o uso.",
        termKey: "exp-sql",
      },
      {
        requirement: "Power BI",
        status: "met",
        note: "Aparece no resumo, ligado à área comercial.",
        termKey: "summary-powerbi",
      },
      {
        requirement: "Python",
        status: "met",
        note: "Usado para automatizar 8 relatórios.",
        termKey: "exp-python",
      },
      {
        requirement: "Apresentar resultados ao negócio",
        status: "partial",
        note: "Trabalha com a área comercial, mas não cita apresentações.",
        termKey: "summary-area",
      },
    ],
  },
  {
    id: "engenharia",
    title: "Engenharia de Dados",
    score: 38,
    band: "low",
    scoreLabel: "Aderência baixa",
    annotations: [
      {
        requirement: "SQL",
        status: "met",
        note: "Consultas em SQL aparecem na experiência.",
        termKey: "exp-sql",
      },
      {
        requirement: "Pipelines de dados",
        status: "partial",
        note: "Automatizou relatórios com Python, sem pipeline descrito.",
        termKey: "exp-python",
      },
      {
        requirement: "Apache Spark",
        status: "missing",
        note: "Não encontrado no currículo.",
      },
      {
        requirement: "AWS",
        status: "missing",
        note: "Não encontrado no currículo.",
      },
    ],
  },
];

export type NumberedAnnotation = Annotation & { marker?: number };

export function numberAnnotations(annotations: Annotation[]): NumberedAnnotation[] {
  let nextMarker = 1;
  return annotations.map((annotation) =>
    annotation.termKey ? { ...annotation, marker: nextMarker++ } : annotation,
  );
}

export function findResumeLine(termKey: ResumeTermKey): ResumeText {
  const lines = [exampleResume.summary, ...exampleResume.experience.bullets];
  return lines.find((line) =>
    line.some((part) => typeof part !== "string" && part.key === termKey),
  )!;
}
