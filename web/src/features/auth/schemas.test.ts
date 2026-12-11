import { describe, expect, it } from "vitest";

import { signInSchema, signUpSchema } from "./schemas";

const validSignUp = { name: "Ana Ribeiro", email: "ana@example.com", password: "senha-segura" };

function firstError(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.error?.issues[0]?.message;
}

describe("signUpSchema", () => {
  it("accepts a valid account and normalizes the email", () => {
    const result = signUpSchema.parse({ ...validSignUp, email: "  Ana@Example.COM " });

    expect(result.email).toBe("ana@example.com");
  });

  it("trims the name", () => {
    expect(signUpSchema.parse({ ...validSignUp, name: "  Ana  " }).name).toBe("Ana");
  });

  it.each([
    [{ name: "A" }, "Informe seu nome, com pelo menos 2 letras."],
    [{ name: "x".repeat(81) }, "Use até 80 caracteres no nome."],
    [{ email: "" }, "Informe seu email."],
    [{ email: "ana-sem-arroba.com" }, "Digite um email válido, como nome@email.com."],
    [{ password: "curta" }, "Use pelo menos 8 caracteres."],
    [{ password: "x".repeat(129) }, "Use no máximo 128 caracteres."],
  ])("rejects %j with a clear message", (override, message) => {
    const result = signUpSchema.safeParse({ ...validSignUp, ...override });

    expect(result.success).toBe(false);
    expect(firstError(result)).toBe(message);
  });

  it("does not require uppercase letters, numbers or symbols", () => {
    expect(signUpSchema.safeParse({ ...validSignUp, password: "somenteletras" }).success).toBe(
      true,
    );
  });
});

describe("signInSchema", () => {
  it("asks for the password when it is empty", () => {
    const result = signInSchema.safeParse({ email: "ana@example.com", password: "" });

    expect(firstError(result)).toBe("Informe sua senha.");
  });

  it("does not apply the sign-up length rule, so older passwords still work", () => {
    expect(signInSchema.safeParse({ email: "ana@example.com", password: "curta" }).success).toBe(
      true,
    );
  });
});
