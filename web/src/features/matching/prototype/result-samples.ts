import { evaluationCases } from "./evaluation-cases";
import type { Sample, SampleItem } from "./scoring";

const dadosJunior: Sample = evaluationCases["dados-junior"];
const techJunior: Sample = evaluationCases["tech-junior"];

function change(
  base: Sample,
  id: string,
  changes: Record<string, Partial<SampleItem>>,
  details: Partial<Sample> = {},
): Sample {
  return {
    ...base,
    ...details,
    id,
    items: base.items.map((item) => ({ ...item, ...changes[item.text] })),
  };
}

export const changedResume = change(
  dadosJunior,
  "changed-resume",
  {
    "Excel avançado": { gap_answer: "has_not_listed" },
    "Python para análise de dados": { gap_answer: "has_not_listed" },
    Estatística: { gap_answer: "does_not_have" },
  },
  { has_resume_changed: true },
);

export const olderAnalysis: Sample = {
  ...changedResume,
  id: "older-analysis",
  newer_match_id: "new-analysis",
};

export const newAnalysis = change(
  dadosJunior,
  "new-analysis",
  {
    "Excel avançado": {
      classification: "meets",
      previous_classification: "partial",
      reason: "Há macros e Power Query em uso no trabalho atual.",
      evidence: [
        {
          source: "Assistente Administrativa, Distribuidora Pinhão Exemplo",
          quote: "Automatizei com macros e Power Query o fechamento semanal do estoque.",
        },
      ],
    },
    "Python para análise de dados": {
      classification: "meets",
      previous_classification: "partial",
      reason: "Um projeto usa Python para analisar as vendas.",
      evidence: [
        {
          source: "Projeto Vendas de uma padaria",
          quote: "Calculei com Python a previsão de vendas do mês seguinte.",
        },
      ],
    },
    Estatística: { gap_answer: "does_not_have" },
  },
  { created_at: "2026-12-15T13:00:00Z" },
);

export const uncertainItems = change(evaluationCases["dados-senior"], "uncertain", {
  "Python para modelagem": { uncertain_reason: "resume_evidence_not_found", evidence: [] },
  "SQL com grandes bases": {
    uncertain_reason: "resume_evidence_not_found",
    requirement_uncertain_reason: "job_quote_not_found",
    evidence: [],
  },
  "Projetos com LLMs": { uncertain_reason: "inconsistent_classification" },
});

export const removedItems = change(evaluationCases["tech-pleno"], "removed", {
  "Inglês avançado": { is_removed: true },
  "Senso de dono e organização": { is_removed: true },
});

export const allMet: Sample = {
  ...techJunior,
  id: "all-met",
  items: techJunior.items.filter(
    ({ classification }) => classification === "meets" || classification === "not_assessable",
  ),
};

export const withoutScore: Sample = {
  ...techJunior,
  id: "without-score",
  job: { title: null, company: "Café Bromélia Fictício" },
  items: techJunior.items
    .filter(({ classification }) => classification === "not_assessable")
    .flatMap((item) => [
      {
        ...item,
        id: "weekends",
        text: "Trabalhar em fins de semana",
        source_quote: "Disponibilidade para trabalhar aos sábados e domingos",
        reason: "O currículo não informa disponibilidade de horário.",
      },
      {
        ...item,
        id: "punctuality",
        text: "Pontualidade",
        source_quote: "Pessoa pontual e comprometida",
        reason: "O currículo não permite avaliar esse comportamento.",
      },
    ]),
};
