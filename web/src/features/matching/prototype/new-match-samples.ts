import type { ResumeOption, SavedJob } from "../new-match/new-match";
import type { FoundJob } from "../progress/match-copy";

export const jobDescription = `Analista de Dados Júnior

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

export const foundJob: FoundJob = {
  title: "Analista de Dados Júnior",
  company: "Clínicas Girassol Fictícias",
  requirementCount: 10,
};

export const savedJob: SavedJob = {
  id: "job",
  title: foundJob.title,
  company: foundJob.company,
  description: jobDescription,
};

export const resumes: ResumeOption[] = [
  { id: "1", title: "curriculo-patricia-nunes", confirmed_at: "2026-12-14T13:00:00Z" },
  { id: "2", title: "curriculo-patricia-administrativo", confirmed_at: "2026-12-10T13:00:00Z" },
  { id: "3", title: "Patricia Nunes 2025", confirmed_at: "2026-11-28T13:00:00Z" },
  {
    id: "4",
    title: "Curriculo-Patricia-Nunes-Analista-de-Dados-versao-final-revisada",
    confirmed_at: "2026-11-20T13:00:00Z",
  },
  { id: "5", title: "patricia-estagio", confirmed_at: "2026-10-02T13:00:00Z" },
  { id: "6", title: "patricia-ingles", confirmed_at: "2026-09-15T13:00:00Z" },
];

export const newResume: ResumeOption = {
  id: "new",
  title: "curriculo-patricia-dados-novo",
  confirmed_at: "2026-12-16T13:00:00Z",
};

export function descriptionWith(length: number): string {
  return jobDescription.padEnd(length, "\n- Participar das reuniões semanais da equipe.");
}
