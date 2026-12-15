/** The words one flow uses on the shared progress screen. */
export type ExecutionCopy = {
  subject: "análise" | "leitura";
  runningTitle: string;
  succeededTitle: string;
  leaveNotice?: string;
  steps: Record<string, { label: string; description?: string }>;
  errors?: Record<string, string>;
};
