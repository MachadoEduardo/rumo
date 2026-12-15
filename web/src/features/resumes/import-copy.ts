import type { ExecutionCopy } from "@/shared/executions/execution-copy";

export function resumeImportCopy(resumeTitle: string): ExecutionCopy {
  return {
    subject: "leitura",
    runningTitle: `Lendo ${resumeTitle}`,
    succeededTitle: "Pronto para você conferir",
    leaveNotice:
      "Você pode sair desta página. A leitura continua, e o currículo fica na sua lista.",
    steps: {
      reading_document: {
        label: "Lendo o arquivo",
        description: "Tiramos o texto do PDF ou DOCX.",
      },
      extracting_resume: {
        label: "Extraindo os dados",
        description:
          "Separamos experiências, projetos, formação, competências, idiomas e certificações.",
      },
      checking_extraction: {
        label: "Conferindo o resultado",
        description: "Procuramos datas trocadas, competências repetidas e links inválidos.",
      },
    },
    errors: {
      resume_no_text:
        "Não encontramos texto no arquivo. Se ele for uma imagem escaneada, envie o PDF exportado do editor de texto.",
      resume_not_found: "O currículo foi excluído antes de a leitura terminar.",
    },
  };
}
