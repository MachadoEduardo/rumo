import type { Education, Language, ParsedResume, SkillOutput } from "@/shared/api";

export type {
  Certification,
  Education,
  Experience,
  Language,
  PersonalInformation,
  Project,
} from "@/shared/api";

export type Skill = SkillOutput;

/** Dates are YYYY-MM or YYYY. */
export type ResumeContent = ParsedResume;

export type EducationLevel = Education["level"];

export const educationLevels: Record<EducationLevel, string> = {
  high_school: "Ensino médio",
  technical: "Técnico",
  undergraduate: "Graduação",
  postgraduate: "Pós-graduação",
  masters: "Mestrado",
  doctorate: "Doutorado",
  other: "Outro",
};

export type LanguageLevel = NonNullable<Language["level"]>;

export const languageLevels: Record<LanguageLevel, string> = {
  basic: "Básico",
  intermediate: "Intermediário",
  advanced: "Avançado",
  fluent: "Fluente",
  native: "Nativo",
};
