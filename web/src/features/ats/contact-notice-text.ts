import type { ContactField } from "./api";

const fieldNames: Record<ContactField, string> = {
  name: "nome",
  phone: "telefone",
  email: "e-mail",
};

const inPortuguese = new Intl.ListFormat("pt-BR", { type: "conjunction" });

export function contactNoticeText(missing: ContactField[]): { message: string; action: string } {
  const names = missing.map((field) => fieldNames[field]);
  if (names.length === 1) {
    return { message: `Falta seu ${names[0]}.`, action: `Adicionar ${names[0]}` };
  }
  const list = inPortuguese.format(names.map((name) => `seu ${name}`));
  return { message: `Faltam ${list}.`, action: "Completar contato" };
}
