import type { ExecutionStep, StepStatus } from "./api";

const STEP_LABELS: Record<string, string> = {
  reading_resume: "Lendo o currículo",
  analyzing_job: "Analisando a vaga",
  comparing_requirements: "Comparando os requisitos",
};

const ERROR_MESSAGES: Record<string, string> = {
  demo_simulated_failure:
    "A análise da vaga falhou em todas as tentativas. Essa falha foi simulada.",
  worker_lost: "O processamento parou no meio do caminho.",
  llm_rate_limited:
    "O modelo recebeu pedidos demais em pouco tempo. Tente de novo em alguns minutos.",
  llm_quota_exhausted: "O limite diário do modelo gratuito acabou. Tente de novo amanhã.",
  llm_unavailable: "O modelo não respondeu. Tente de novo em alguns minutos.",
  llm_invalid_response: "O modelo respondeu fora do formato esperado.",
  llm_auth_failed: "O modelo recusou o pedido.",
  llm_request_rejected: "O modelo recusou o pedido.",
  llm_recording_missing: "Não há resposta gravada para esse pedido.",
};

const DEFAULT_ERROR_MESSAGE = "Algo deu errado durante o processamento.";

export function stepLabel(key: string): string {
  return STEP_LABELS[key] ?? key;
}

export function errorMessage(code: string | null): string {
  return (code && ERROR_MESSAGES[code]) || DEFAULT_ERROR_MESSAGE;
}

const secondsFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

const NO_BREAK_SPACE = " ";

export function formatDuration(milliseconds: number): string {
  const seconds = Math.max(milliseconds, 0) / 1000;
  if (seconds < 10) return `${secondsFormat.format(seconds)}${NO_BREAK_SPACE}s`;
  if (seconds < 60) return `${Math.round(seconds)}${NO_BREAK_SPACE}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  const minutesText = `${minutes}${NO_BREAK_SPACE}min`;
  return rest === 0 ? minutesText : `${minutesText} ${rest}${NO_BREAK_SPACE}s`;
}

export function stepDuration(step: ExecutionStep): number | null {
  if (!step.started_at || !step.finished_at) return null;
  return Date.parse(step.finished_at) - Date.parse(step.started_at);
}

export function stepStatusText(step: ExecutionStep): string {
  const texts: Record<StepStatus, string> = {
    pending: "Aguardando",
    running: "Em andamento",
    succeeded: "Concluída",
    failed: "Falhou",
  };
  const duration = stepDuration(step);
  if (step.status === "succeeded" && duration !== null) {
    return `Concluída em ${formatDuration(duration)}`;
  }
  return texts[step.status];
}
