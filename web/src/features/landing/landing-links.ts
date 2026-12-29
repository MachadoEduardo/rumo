import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";

export const SIGN_UP_HREF = "/cadastro";
export const SIGN_UP_LABEL = IS_DEMO_MODE ? "Abrir demonstração" : "Analisar meu currículo";
export const SIGN_IN_HREF = "/entrar";
export const REPOSITORY_HREF = "https://github.com/MachadoEduardo/rumo";

export const sectionLinks = [
  { href: "#demonstracao", label: "Demonstração" },
  { href: "#como-funciona", label: "Como funciona" },
  { href: "#diferenciais", label: "Diferenciais" },
  { href: "#perguntas", label: "Perguntas" },
] as const;
