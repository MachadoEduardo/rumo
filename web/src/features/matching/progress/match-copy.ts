import type { ExecutionCopy } from "@/shared/executions/execution-copy";

import { countOf } from "../result/result-text";

/** Known once the first step ends, or from the start when the job was analyzed before. */
export type FoundJob = { title: string | null; company: string | null; requirementCount: number };

/** Trying again would fail the same way: the text of the job has to change. */
const TEXT_PROBLEMS = ["not_a_job_posting", "job_without_requirements"];

export function needsAnotherText(errorCode: string | null): boolean {
  return errorCode !== null && TEXT_PROBLEMS.includes(errorCode);
}

export function matchCopy(found: FoundJob | null): ExecutionCopy {
  return {
    subject: "análise",
    runningTitle: "Analisando",
    succeededTitle: "Resultado pronto",
    leaveNotice:
      "Você pode sair desta página. A análise continua, e o resultado fica na página da vaga.",
    steps: {
      analyzing_job: {
        label: "Analisando a vaga",
        description: found
          ? `${countOf(found.requirementCount, "requisito encontrado", "requisitos encontrados")}.`
          : "Separamos o cargo, a empresa e cada requisito.",
      },
      comparing_requirements: {
        label: "Comparando os requisitos",
        description: "Procuramos no currículo o trecho que comprova cada um.",
      },
      checking_result: {
        label: "Conferindo o resultado",
        description: "Confirmamos se os trechos existem e somamos o tempo de experiência.",
      },
    },
    errors: {
      not_a_job_posting: "O texto não parece ser de uma vaga. Cole a descrição com os requisitos.",
      job_without_requirements:
        "Não encontramos requisitos no texto. Confira se a descrição está completa.",
    },
  };
}
