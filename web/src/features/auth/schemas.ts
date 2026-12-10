import { z } from "zod";

// Same rules as the API (api/app/modules/auth/schemas.py); the API has the final word.
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Informe seu email.")
  .max(254, "Use um email com até 254 caracteres.")
  .regex(EMAIL_PATTERN, "Digite um email válido, como nome@email.com.");

export const signInSchema = z.object({
  email,
  password: z
    .string()
    .min(1, "Informe sua senha.")
    .max(PASSWORD_MAX_LENGTH, "A senha tem no máximo 128 caracteres."),
});

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe seu nome, com pelo menos 2 letras.")
    .max(80, "Use até 80 caracteres no nome."),
  email,
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `Use pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`)
    .max(PASSWORD_MAX_LENGTH, "Use no máximo 128 caracteres."),
});

export type SignInInput = z.input<typeof signInSchema>;
export type SignInData = z.output<typeof signInSchema>;
export type SignUpInput = z.input<typeof signUpSchema>;
export type SignUpData = z.output<typeof signUpSchema>;
