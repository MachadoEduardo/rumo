import type { ExecutionStatus, ExecutionStep, StepStatus } from "./api";
import type { ExecutionCopy } from "./execution-copy";

const ERROR_MESSAGES: Record<string, string> = {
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

export function stepLabel(key: string, copy: ExecutionCopy): string {
  return copy.steps[key]?.label ?? key;
}

export function errorMessage(code: string | null, copy: ExecutionCopy): string {
  return (code && (copy.errors?.[code] ?? ERROR_MESSAGES[code])) || DEFAULT_ERROR_MESSAGE;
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

export function stepStatusText(step: ExecutionStep, executionStatus?: ExecutionStatus): string {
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
  if (step.status === "pending" && executionStatus === "failed") return "Não começou";
  return texts[step.status];
}
