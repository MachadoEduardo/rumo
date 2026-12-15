import type { Execution } from "@/shared/executions/api";
import { apiRequest } from "@/shared/lib/api-client";

export type DemoOutcome = "success" | "fail_once" | "fail";

export function startDemoExecution(outcome: DemoOutcome): Promise<Execution> {
  return apiRequest<Execution>("/executions/demo", { method: "POST", body: { outcome } });
}
