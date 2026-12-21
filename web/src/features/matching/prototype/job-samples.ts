import type { JobDetail, JobSummary, MatchStatus, MatchSummary } from "../match-summary";

const jobDescription = `Analista de Dados Júnior

As Clínicas Girassol Fictícias têm 14 unidades no Sul do país. A pessoa contratada vai apoiar a diretoria com relatórios sobre agendamentos e atendimento.

Requisitos
- 1 ano de experiência como analista de dados ou em função parecida.
- Excel avançado.
- Consultas em SQL.
- Criação de painéis em Power BI ou Tableau.
- Ensino superior completo em qualquer área.
- Facilidade para apresentar resultados a pessoas que não são da área técnica.
- Trabalho presencial em Curitiba, de segunda a sexta.

Desejável
- Python para análise de dados.
- Conhecimento de estatística.
- Inglês intermediário.

Salário compatível com o mercado e plano odontológico.`;

type Names = [id: string, title: string | null, company: string | null];
type MatchSample = [created_at: string, outcome: number | null | MatchStatus, resume_title: string];

function job([id, title, company]: Names, created_at: string, matches: MatchSample[]): JobDetail {
  return {
    id,
    title,
    company,
    created_at,
    description: jobDescription,
    matches: matches.map(([matchDate, outcome, resume_title], index) => ({
      id: `${id}-${index}`,
      job: { title, company },
      created_at: matchDate,
      resume_title,
      status: typeof outcome === "string" ? outcome : "done",
      score: typeof outcome === "string" ? null : outcome,
    })),
  };
}

const DATA_RESUME = "curriculo-patricia-nunes";
const OFFICE_RESUME = "curriculo-patricia-administrativo";
const LONG_RESUME = "Curriculo-Patricia-Nunes-Analista-de-Dados-versao-final-revisada";

export const jobWithSeveralMatches = job(
  ["several", "Analista de Dados Júnior", "Clínicas Girassol Fictícias"],
  "2026-12-12T13:00:00Z",
  [
    ["2026-12-15T17:42:00Z", 71, DATA_RESUME],
    ["2026-12-12T13:20:00Z", 63, DATA_RESUME],
    ["2026-12-12T13:02:00Z", 38, OFFICE_RESUME],
  ],
);

export const jobWithOneMatch = job(
  ["one", "Assistente de Dados", "Distribuidora Pinhão Exemplo"],
  "2026-12-10T13:00:00Z",
  [["2026-12-10T13:05:00Z", 86, DATA_RESUME]],
);

export const jobBeingRead = job(["reading", null, null], "2026-12-16T12:00:00Z", [
  ["2026-12-16T12:00:00Z", "analyzing", DATA_RESUME],
]);

export const jobBeingAnalyzed = job(
  ["again", "Analista de Dados Júnior", "Clínicas Girassol Fictícias"],
  "2026-12-12T13:00:00Z",
  [
    ["2026-12-16T12:00:00Z", "analyzing", OFFICE_RESUME],
    ["2026-12-12T13:20:00Z", 63, DATA_RESUME],
  ],
);

export const jobWithFailedMatch = job(
  ["failed", "Analista de BI Pleno", "Banco Araucária Exemplo"],
  "2026-12-08T13:00:00Z",
  [["2026-12-08T13:00:00Z", "failed", DATA_RESUME]],
);

export const jobWithoutMatches = job(
  ["none", "Auxiliar Administrativo", "Mercado Ipê Fictício"],
  "2026-11-20T13:00:00Z",
  [],
);

export const jobWithoutNames = job(["unnamed", null, null], "2026-11-18T13:00:00Z", [
  ["2026-11-18T13:00:00Z", null, OFFICE_RESUME],
]);

export const jobWithLongNames = job(
  [
    "long",
    "Pessoa Analista de Dados Pleno para o Time de Inteligência Comercial e Planejamento de Demanda",
    "Companhia Exemplo de Distribuição e Logística Integrada do Sul do Brasil",
  ],
  "2026-11-15T13:00:00Z",
  [["2026-11-15T13:00:00Z", 52, LONG_RESUME]],
);

export const manyJobs = [
  jobWithSeveralMatches,
  jobWithOneMatch,
  jobWithFailedMatch,
  jobWithoutMatches,
  jobWithoutNames,
  jobWithLongNames,
];

export function toSummary({ id, title, company, created_at, matches }: JobDetail): JobSummary {
  const latest =
    matches.find(({ status }) => status === "analyzing") ??
    matches.find(({ status }) => status === "done") ??
    matches.at(0);
  return {
    id,
    title,
    company,
    created_at,
    match_count: matches.length,
    latest_match: latest ?? null,
  };
}

export function latestMatches(jobs: JobDetail[]): MatchSummary[] {
  return jobs
    .flatMap(({ matches }) => matches)
    .toSorted((a, b) => b.created_at.localeCompare(a.created_at));
}
