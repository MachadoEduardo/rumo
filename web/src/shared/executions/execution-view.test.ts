import { describe, expect, it } from "vitest";

import type { Execution, ExecutionStep, StepStatus } from "./api";
import type { ExecutionCopy } from "./execution-copy";
import {
  announcement,
  currentStepIndex,
  dumoStateFor,
  retryDelayText,
  secondsUntil,
} from "./execution-view";

const copy: ExecutionCopy = {
  subject: "análise",
  runningTitle: "Analisando",
  succeededTitle: "Análise concluída",
  steps: {
    reading_resume: { label: "Lendo o currículo" },
    analyzing_job: { label: "Analisando a vaga" },
  },
};

const KEYS = ["reading_resume", "analyzing_job", "comparing_requirements"];

function steps(...statuses: StepStatus[]): ExecutionStep[] {
  return statuses.map((status, index) => ({
    key: KEYS[index],
    status,
    started_at: null,
    finished_at: null,
  }));
}

function execution(overrides: Partial<Execution>): Execution {
  return {
    id: "1",
    flow_type: "demo.fail_once",
    status: "running",
    attempt_number: 1,
    max_attempts: 3,
    next_attempt_at: null,
    error_code: null,
    created_at: "2026-12-11T10:00:00.000Z",
    steps: steps("pending", "pending", "pending"),
    ...overrides,
  };
}

describe("dumoStateFor", () => {
  it("matches the Dumo to each status", () => {
    expect(dumoStateFor("pending")).toBe("processing");
    expect(dumoStateFor("running")).toBe("processing");
    expect(dumoStateFor("retry_scheduled")).toBe("uncertain");
    expect(dumoStateFor("succeeded")).toBe("success");
    expect(dumoStateFor("failed")).toBe("error");
  });
});

describe("currentStepIndex", () => {
  it("points to the running or failed step", () => {
    expect(currentStepIndex(steps("succeeded", "running", "pending"))).toBe(1);
    expect(currentStepIndex(steps("succeeded", "failed", "pending"))).toBe(1);
  });

  it("starts at the first step and ends at the last one", () => {
    expect(currentStepIndex(steps("pending", "pending", "pending"))).toBe(0);
    expect(currentStepIndex(steps("succeeded", "succeeded", "succeeded"))).toBe(2);
  });
});

describe("secondsUntil", () => {
  const moment = "2026-12-11T10:00:05.000Z";

  it("rounds a fraction up so the count never shows 0 too early", () => {
    expect(secondsUntil(moment, Date.parse("2026-12-11T10:00:00.800Z"))).toBe(5);
    expect(secondsUntil(moment, Date.parse("2026-12-11T10:00:04.100Z"))).toBe(1);
  });

  it("never goes below zero once the moment has passed", () => {
    expect(secondsUntil(moment, Date.parse("2026-12-11T10:00:09.000Z"))).toBe(0);
  });
});

describe("retry announcement", () => {
  const waiting = execution({
    status: "retry_scheduled",
    attempt_number: 2,
    next_attempt_at: "2026-12-11T10:00:44.000Z",
    steps: [
      { key: KEYS[0], status: "succeeded", started_at: null, finished_at: null },
      {
        key: KEYS[1],
        status: "failed",
        started_at: "2026-12-11T10:00:11.500Z",
        finished_at: "2026-12-11T10:00:14.000Z",
      },
      { key: KEYS[2], status: "pending", started_at: null, finished_at: null },
    ],
  });

  it("says the scheduled wait, not a countdown", () => {
    expect(retryDelayText(waiting)).toBe("em 30 s");
    expect(announcement(waiting, copy)).toBe("Uma etapa falhou. Tentativa 3 de 3 em 30 s.");
  });

  it("names the running step", () => {
    const running = execution({ steps: steps("succeeded", "running", "pending") });

    expect(announcement(running, copy)).toBe("Analisando a vaga.");
  });
});
