/** Mirrors the contract of the Resume Parser in the API. Dates are YYYY-MM or YYYY. */

export type PersonalInformation = {
  name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  links: string[];
};

export type Experience = {
  company: string;
  role: string;
  start_date: string | null;
  end_date: string | null;
  description: string[];
};

export type Project = {
  name: string;
  description: string[];
  technologies: string[];
  link: string | null;
};

export const educationLevels = {
  high_school: "Ensino médio",
  technical: "Técnico",
  undergraduate: "Graduação",
  postgraduate: "Pós-graduação",
  masters: "Mestrado",
  doctorate: "Doutorado",
  other: "Outro",
} as const;

export type EducationLevel = keyof typeof educationLevels;

export type Education = {
  institution: string;
  course: string;
  level: EducationLevel;
  start_date: string | null;
  end_date: string | null;
};

export type Skill = {
  name: string;
  category: "technical" | "behavioral";
  evidence: "explicitly_listed" | "experience" | "project" | "education";
};

export const languageLevels = {
  basic: "Básico",
  intermediate: "Intermediário",
  advanced: "Avançado",
  fluent: "Fluente",
  native: "Nativo",
} as const;

export type LanguageLevel = keyof typeof languageLevels;

export type Language = { name: string; level: LanguageLevel | null };

export type Certification = { name: string; issuer: string | null; year: number | null };

export type ResumeContent = {
  personal_information: PersonalInformation;
  summary: string | null;
  experiences: Experience[];
  projects: Project[];
  education: Education[];
  skills: Skill[];
  languages: Language[];
  certifications: Certification[];
  extraction_warnings: { field: string; message: string }[];
};
