import type { ResumeStatus, ResumeSummary } from "./api";

export const resumeStatusLabels: Record<ResumeStatus, string> = {
  importing: "Leitura em andamento",
  import_failed: "A leitura não terminou",
  ready_for_review: "Falta conferir os dados",
  confirmed: "Dados confirmados",
};

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function resumeFileDetails({
  file_type,
  created_at,
}: Pick<ResumeSummary, "file_type" | "created_at">): string {
  return `${file_type.toUpperCase()} · enviado em ${dateFormat.format(new Date(created_at))}`;
}
