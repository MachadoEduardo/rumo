import { describe, expect, it } from "vitest";

import { formattingNoticeText } from "./formatting-notice-text";

describe("formattingNoticeText", () => {
  it("names the only thing found", () => {
    expect(formattingNoticeText(["text_boxes"])).toBe(
      "O arquivo que você enviou tem caixas de texto. Alguns sistemas de triagem leem esse conteúdo fora de ordem.",
    );
  });

  it("lists everything found in a single notice", () => {
    expect(formattingNoticeText(["tables", "columns", "text_boxes"])).toBe(
      "O arquivo que você enviou tem tabelas, colunas e caixas de texto. Alguns sistemas de triagem leem esse conteúdo fora de ordem.",
    );
  });
});
