import { describe, expect, it } from "vitest";

import type { ExecutionCopy } from "./execution-copy";
import { errorMessage, formatDuration, stepLabel, stepStatusText } from "./execution-text";

const NBSP = " ";

const copy: ExecutionCopy = {
  subject: "análise",
  runningTitle: "Analisando",
  succeededTitle: "Análise concluída",
  steps: {
    reading_resume: { label: "Lendo o currículo" },
    analyzing_job: { label: "Analisando a vaga" },
  },
  errors: { flow_error: "Erro próprio do fluxo." },
};

describe("formatDuration", () => {
  it("shows one decimal under ten seconds", () => {
    expect(formatDuration(1500)).toBe(`1,5${NBSP}s`);
    expect(formatDuration(2000)).toBe(`2${NBSP}s`);
  });

  it("rounds between ten seconds and a minute", () => {
    expect(formatDuration(12_400)).toBe(`12${NBSP}s`);
  });

  it("switches to minutes from one minute on", () => {
    expect(formatDuration(60_000)).toBe(`1${NBSP}min`);
    expect(formatDuration(65_000)).toBe(`1${NBSP}min 5${NBSP}s`);
  });

  it("never lets a line break split a number from its unit", () => {
    expect(formatDuration(3000)).not.toMatch(/\d /);
    expect(formatDuration(65_000)).not.toMatch(/\d /);
  });
});

describe("stepStatusText", () => {
  it("adds how long a finished step took", () => {
    const step = {
      key: "reading_resume",
      status: "succeeded" as const,
      started_at: "2026-12-11T10:00:00.000Z",
      finished_at: "2026-12-11T10:00:01.500Z",
    };

    expect(stepStatusText(step)).toBe(`Concluída em 1,5${NBSP}s`);
  });

  it("describes the other states in words", () => {
    const base = { key: "analyzing_job", started_at: null, finished_at: null };

    expect(stepStatusText({ ...base, status: "pending" })).toBe("Aguardando");
    expect(stepStatusText({ ...base, status: "running" })).toBe("Em andamento");
    expect(stepStatusText({ ...base, status: "failed" })).toBe("Falhou");
    expect(stepStatusText({ ...base, status: "pending" }, "failed")).toBe("Não começou");
  });
});

describe("labels and messages", () => {
  it("falls back to the key for an unknown step", () => {
    expect(stepLabel("reading_resume", copy)).toBe("Lendo o currículo");
    expect(stepLabel("new_step", copy)).toBe("new_step");
  });

  it("falls back to a generic message for an unknown error", () => {
    expect(errorMessage("worker_lost", copy)).toBe("O processamento parou no meio do caminho.");
    expect(errorMessage("anything", copy)).toBe("Algo deu errado durante o processamento.");
    expect(errorMessage(null, copy)).toBe("Algo deu errado durante o processamento.");
  });

  it.each([
    "llm_rate_limited",
    "llm_quota_exhausted",
    "llm_unavailable",
    "llm_invalid_response",
    "llm_auth_failed",
    "llm_request_rejected",
    "llm_recording_missing",
  ])("has a specific message for the model error %s", (code) => {
    expect(errorMessage(code, copy)).not.toBe(errorMessage(null, copy));
  });

  it("uses the messages of the flow", () => {
    expect(errorMessage("flow_error", copy)).toBe("Erro próprio do fluxo.");
  });

  it("tells when to try again after the daily limit", () => {
    expect(errorMessage("llm_quota_exhausted", copy)).toBe(
      "O limite diário do modelo gratuito acabou. Tente de novo amanhã.",
    );
  });
});
