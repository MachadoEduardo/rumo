import type { FormattingIssue } from "./api";

const issueNames: Record<FormattingIssue, string> = {
  tables: "tabelas",
  columns: "colunas",
  text_boxes: "caixas de texto",
};

const inPortuguese = new Intl.ListFormat("pt-BR", { type: "conjunction" });

export function formattingNoticeText(issues: FormattingIssue[]): string {
  const list = inPortuguese.format(issues.map((issue) => issueNames[issue]));
  return `O arquivo que você enviou tem ${list}. Alguns sistemas de triagem leem esse conteúdo fora de ordem.`;
}
