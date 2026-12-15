import type { ExecutionCopy } from "@/shared/executions/execution-copy";

export const demonstrationCopy: ExecutionCopy = {
  subject: "análise",
  runningTitle: "Analisando",
  succeededTitle: "Análise concluída",
  steps: {
    reading_resume: { label: "Lendo o currículo" },
    analyzing_job: { label: "Analisando a vaga" },
    comparing_requirements: { label: "Comparando os requisitos" },
  },
  errors: {
    demo_simulated_failure:
      "A análise da vaga falhou em todas as tentativas. Essa falha foi simulada.",
  },
};
