import { describe, expect, it } from "vitest";

import { contactNoticeText } from "./contact-notice-text";

describe("contactNoticeText", () => {
  it("names the only thing missing", () => {
    expect(contactNoticeText(["phone"])).toEqual({
      message: "Falta seu telefone.",
      action: "Adicionar telefone",
    });
  });

  it("lists everything missing in a single notice", () => {
    expect(contactNoticeText(["name", "phone", "email"])).toEqual({
      message: "Faltam seu nome, seu telefone e seu e-mail.",
      action: "Completar contato",
    });
  });
});
