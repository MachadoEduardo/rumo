import { describe, expect, it } from "vitest";

import { ApiError, NetworkError } from "@/shared/lib/api-client";

import type { Execution, ExecutionStatus } from "../api";
import { nextRefresh } from "./use-followed-execution";

function executionIn(status: ExecutionStatus): Execution {
  return {
    id: "execution-1",
    flow_type: "match.analyze",
    status,
    attempt_number: 1,
    max_attempts: 3,
    next_attempt_at: null,
    error_code: null,
    created_at: "2026-12-28T13:00:00Z",
    steps: [],
  };
}

describe("nextRefresh", () => {
  it("asks again in 2 seconds while the execution is not over", () => {
    expect(nextRefresh(executionIn("pending"), null)).toBe(2000);
    expect(nextRefresh(executionIn("running"), null)).toBe(2000);
    expect(nextRefresh(executionIn("retry_scheduled"), null)).toBe(2000);
  });

  it("stops when the execution is over", () => {
    expect(nextRefresh(executionIn("succeeded"), null)).toBe(false);
    expect(nextRefresh(executionIn("failed"), null)).toBe(false);
  });

  it("keeps asking while the server cannot be reached", () => {
    expect(nextRefresh(executionIn("running"), new NetworkError())).toBe(2000);
    expect(nextRefresh(executionIn("running"), new ApiError(500, "server_unavailable", ""))).toBe(
      2000,
    );
  });

  it("stops when asking again would get the same refusal", () => {
    expect(nextRefresh(executionIn("running"), new ApiError(404, "execution_not_found", ""))).toBe(
      false,
    );
    expect(nextRefresh(executionIn("running"), new ApiError(401, "not_authenticated", ""))).toBe(
      false,
    );
  });
});
