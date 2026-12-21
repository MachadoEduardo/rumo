import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/lib/api-client";

import { activeExecutionHref } from "./active-execution";

function conflict(flow_type: string) {
  return new ApiError(409, "execution_in_progress", "", { flow_type, subject_id: "1" });
}

describe("activeExecutionHref", () => {
  it("leads to the page of what is running", () => {
    expect(activeExecutionHref(conflict("resume.import"))).toBe("/curriculos/1");
    expect(activeExecutionHref(conflict("match.analyze"))).toBe("/analises/1");
  });

  it("has nowhere to lead without a known active execution", () => {
    expect(activeExecutionHref(new ApiError(409, "execution_in_progress", ""))).toBeNull();
    expect(activeExecutionHref(conflict("unknown"))).toBeNull();
  });
});
