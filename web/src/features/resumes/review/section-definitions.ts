import {
  Award,
  BriefcaseBusiness,
  FolderCode,
  GraduationCap,
  Languages,
  type LucideIcon,
  TextQuote,
  UserRound,
} from "lucide-react";
import { z } from "zod";

import {
  type EducationLevel,
  educationLevels,
  type LanguageLevel,
  languageLevels,
} from "../resume-content";
import { formatDate, formatPeriod, isBefore, parseTypedDate } from "./resume-dates";
import type { SectionItems, SectionKey } from "./review-draft";

export type FormValues = Record<string, string | boolean>;

export type Field = {
  name: string;
  label: string;
  kind?: "text" | "long" | "select" | "checkbox";
  placeholder?: string;
  hint?: string;
  options?: { value: string; label: string }[];
  isHalf?: boolean;
  /** Name of the checkbox that makes this field unnecessary. */
  disabledBy?: string;
  inputMode?: "email" | "tel" | "url" | "numeric";
};

export type ItemText = {
  title: string;
  subtitle?: string;
  period?: string;
  lines?: string[];
  tags?: string[];
  links?: string[];
};

export type EditableSection = Exclude<SectionKey, "skills">;

export type SectionDefinition<Key extends EditableSection> = {
  key: Key;
  title: string;
  Icon: LucideIcon;
  editTitle: string;
  /** Sections without it hold exactly one item: nothing to add or remove. */
  adding?: { label: string; emptyText: string; removedText: string };
  fields: Field[];
  schema: z.ZodType<SectionItems[Key], FormValues>;
  toForm: (value: SectionItems[Key]) => FormValues;
  emptyForm: FormValues;
  describe: (value: SectionItems[Key]) => ItemText;
};

const linesOf = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const commaSeparated = (text: string) =>
  text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

const required = (message: string) => z.string().trim().min(1, message);

const optionalText = z
  .string()
  .trim()
  .transform((text) => text || null);

const multiline = z.string().transform(linesOf);

const optionalDate = z
  .string()
  .trim()
  .refine((text) => text === "" || parseTypedDate(text) !== null, {
    message: "Use mês e ano, como 03/2022, ou só o ano.",
  })
  .transform(parseTypedDate);

const isLink = (text: string) => /^https?:\/\/\S+$/i.test(text);
const LINK_MESSAGE = "O link precisa começar com http:// ou https://.";

type Period = { start_date: string | null; end_date: string | null; is_ongoing: boolean };

const endsAfterStart = ({ start_date, end_date, is_ongoing }: Period) =>
  is_ongoing || !start_date || !end_date || !isBefore(end_date, start_date);

const hasEnd = ({ end_date, is_ongoing }: Period) => is_ongoing || end_date !== null;

const END_BEFORE_START = {
  message: "A data de fim é anterior à de início.",
  path: ["end_date"],
};

const periodFields = (ongoingLabel: string): Field[] => [
  { name: "start_date", label: "Início", placeholder: "03/2022", isHalf: true },
  {
    name: "end_date",
    label: "Fim",
    placeholder: "12/2024",
    isHalf: true,
    disabledBy: "is_ongoing",
  },
  { name: "is_ongoing", label: ongoingLabel, kind: "checkbox" },
];

const periodToForm = (value: { start_date: string | null; end_date: string | null }) => ({
  start_date: value.start_date ? formatDate(value.start_date) : "",
  end_date: value.end_date ? formatDate(value.end_date) : "",
  is_ongoing: value.end_date === null,
});

const emptyPeriod = { start_date: "", end_date: "", is_ongoing: false };

const optionsOf = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export const personalInformationSection: SectionDefinition<"personal_information"> = {
  key: "personal_information",
  title: "Dados pessoais",
  Icon: UserRound,
  editTitle: "Editar dados pessoais",
  fields: [
    { name: "name", label: "Nome", placeholder: "Marina Duarte" },
    { name: "email", label: "Email", placeholder: "nome@email.com", inputMode: "email" },
    { name: "phone", label: "Telefone", placeholder: "(41) 90000-0101", inputMode: "tel" },
    { name: "location", label: "Cidade", placeholder: "Curitiba, PR" },
    {
      name: "links",
      label: "Links",
      kind: "long",
      placeholder: "https://github.com/seu-usuario",
      hint: "Um por linha: GitHub, LinkedIn, portfólio.",
    },
  ],
  schema: z.object({
    name: optionalText,
    email: optionalText,
    phone: optionalText,
    location: optionalText,
    links: multiline.refine((links) => links.every(isLink), { message: LINK_MESSAGE }),
  }),
  toForm: (value) => ({
    name: value.name ?? "",
    email: value.email ?? "",
    phone: value.phone ?? "",
    location: value.location ?? "",
    links: value.links.join("\n"),
  }),
  emptyForm: { name: "", email: "", phone: "", location: "", links: "" },
  describe: ({ name, email, phone, location, links }) => ({
    title: name ?? "Nome não encontrado",
    subtitle: [location, email, phone].filter(Boolean).join(" · "),
    links,
  }),
};

export const summarySection: SectionDefinition<"summary"> = {
  key: "summary",
  title: "Resumo",
  Icon: TextQuote,
  editTitle: "Editar resumo",
  fields: [
    {
      name: "text",
      label: "Resumo",
      kind: "long",
      placeholder:
        "Desenvolvedora back-end com 5 anos de experiência em APIs com Python e bancos relacionais.",
    },
  ],
  schema: z.object({ text: optionalText }),
  toForm: ({ text }) => ({ text: text ?? "" }),
  emptyForm: { text: "" },
  describe: ({ text }) => ({ title: "", subtitle: text ?? "O currículo não tem resumo." }),
};

export const experienceSection: SectionDefinition<"experiences"> = {
  key: "experiences",
  title: "Experiências",
  Icon: BriefcaseBusiness,
  editTitle: "Editar experiência",
  adding: {
    label: "Adicionar experiência",
    emptyText: "Nenhuma experiência encontrada.",
    removedText: "Experiência removida",
  },
  fields: [
    { name: "role", label: "Cargo", placeholder: "Desenvolvedora Back-end" },
    { name: "company", label: "Empresa", placeholder: "Nome da empresa" },
    ...periodFields("Trabalho aqui atualmente"),
    {
      name: "description",
      label: "O que você fez",
      kind: "long",
      placeholder: "Reduzi de 900 ms para 200 ms a consulta de extratos com índices no PostgreSQL.",
      hint: "Uma atividade ou resultado por linha.",
    },
  ],
  schema: z
    .object({
      role: required("Informe o cargo."),
      company: required("Informe a empresa."),
      start_date: optionalDate,
      end_date: optionalDate,
      is_ongoing: z.boolean(),
      description: multiline,
    })
    .refine(hasEnd, {
      message: "Informe o fim ou marque que é o trabalho atual.",
      path: ["end_date"],
    })
    .refine(endsAfterStart, END_BEFORE_START)
    .transform(({ is_ongoing, ...value }) => ({
      ...value,
      end_date: is_ongoing ? null : value.end_date,
    })) as SectionDefinition<"experiences">["schema"],
  toForm: (value) => ({
    role: value.role,
    company: value.company,
    ...periodToForm(value),
    description: value.description.join("\n"),
  }),
  emptyForm: { role: "", company: "", ...emptyPeriod, description: "" },
  describe: (value) => ({
    title: value.role,
    subtitle: value.company,
    period: formatPeriod(value.start_date, value.end_date, "atual"),
    lines: value.description,
  }),
};

export const projectSection: SectionDefinition<"projects"> = {
  key: "projects",
  title: "Projetos",
  Icon: FolderCode,
  editTitle: "Editar projeto",
  adding: {
    label: "Adicionar projeto",
    emptyText: "Nenhum projeto encontrado. Projetos contam como prova do que você sabe fazer.",
    removedText: "Projeto removido",
  },
  fields: [
    { name: "name", label: "Nome do projeto", placeholder: "Controle de gastos" },
    {
      name: "description",
      label: "O que você fez",
      kind: "long",
      placeholder: "Criei a API em FastAPI e os testes com pytest.",
      hint: "Uma atividade ou resultado por linha.",
    },
    {
      name: "technologies",
      label: "Tecnologias",
      placeholder: "Python, FastAPI, PostgreSQL",
      hint: "Separe por vírgula.",
    },
    {
      name: "link",
      label: "Link (opcional)",
      placeholder: "https://github.com/seu-usuario/projeto",
      inputMode: "url",
    },
  ],
  schema: z.object({
    name: required("Informe o nome do projeto."),
    description: multiline,
    technologies: z.string().transform(commaSeparated),
    link: optionalText.refine((link) => link === null || isLink(link), { message: LINK_MESSAGE }),
  }),
  toForm: (value) => ({
    name: value.name,
    description: value.description.join("\n"),
    technologies: value.technologies.join(", "),
    link: value.link ?? "",
  }),
  emptyForm: { name: "", description: "", technologies: "", link: "" },
  describe: (value) => ({
    title: value.name,
    lines: value.description,
    tags: value.technologies,
    links: value.link ? [value.link] : [],
  }),
};

export const educationSection: SectionDefinition<"education"> = {
  key: "education",
  title: "Formação",
  Icon: GraduationCap,
  editTitle: "Editar formação",
  adding: {
    label: "Adicionar formação",
    emptyText: "Nenhuma formação encontrada.",
    removedText: "Formação removida",
  },
  fields: [
    { name: "course", label: "Curso", placeholder: "Ciência da Computação" },
    { name: "institution", label: "Instituição", placeholder: "Nome da instituição" },
    { name: "level", label: "Nível", kind: "select", options: optionsOf(educationLevels) },
    ...periodFields("Ainda estou cursando"),
  ],
  schema: z
    .object({
      course: required("Informe o curso."),
      institution: required("Informe a instituição."),
      level: z.string().transform((level) => level as EducationLevel),
      start_date: optionalDate,
      end_date: optionalDate,
      is_ongoing: z.boolean(),
    })
    .refine(hasEnd, {
      message: "Informe o fim ou marque que ainda está cursando.",
      path: ["end_date"],
    })
    .refine(endsAfterStart, END_BEFORE_START)
    .transform(({ is_ongoing, ...value }) => ({
      ...value,
      end_date: is_ongoing ? null : value.end_date,
    })) as SectionDefinition<"education">["schema"],
  toForm: (value) => ({
    course: value.course,
    institution: value.institution,
    level: value.level,
    ...periodToForm(value),
  }),
  emptyForm: { course: "", institution: "", level: "undergraduate", ...emptyPeriod },
  describe: (value) => ({
    title: value.course,
    subtitle: `${educationLevels[value.level]} · ${value.institution}`,
    period: formatPeriod(value.start_date, value.end_date, "em andamento"),
  }),
};

export const languageSection: SectionDefinition<"languages"> = {
  key: "languages",
  title: "Idiomas",
  Icon: Languages,
  editTitle: "Editar idioma",
  adding: {
    label: "Adicionar idioma",
    emptyText: "Nenhum idioma encontrado.",
    removedText: "Idioma removido",
  },
  fields: [
    { name: "name", label: "Idioma", placeholder: "Inglês" },
    {
      name: "level",
      label: "Nível",
      kind: "select",
      options: [{ value: "", label: "Não informado" }, ...optionsOf(languageLevels)],
    },
  ],
  schema: z.object({
    name: required("Informe o idioma."),
    level: z.string().transform((level) => (level || null) as LanguageLevel | null),
  }),
  toForm: (value) => ({ name: value.name, level: value.level ?? "" }),
  emptyForm: { name: "", level: "" },
  describe: (value) => ({
    title: value.name,
    subtitle: value.level ? languageLevels[value.level] : "Nível não informado",
  }),
};

export const certificationSection: SectionDefinition<"certifications"> = {
  key: "certifications",
  title: "Certificações",
  Icon: Award,
  editTitle: "Editar certificação",
  adding: {
    label: "Adicionar certificação",
    emptyText: "Nenhuma certificação encontrada.",
    removedText: "Certificação removida",
  },
  fields: [
    { name: "name", label: "Certificação", placeholder: "Fundamentos de Nuvem" },
    { name: "issuer", label: "Quem emitiu (opcional)", placeholder: "Nome da instituição" },
    { name: "year", label: "Ano (opcional)", placeholder: "2023", inputMode: "numeric" },
  ],
  schema: z.object({
    name: required("Informe o nome da certificação."),
    issuer: optionalText,
    year: z
      .string()
      .trim()
      .regex(/^(\d{4})?$/, "Use o ano com quatro números, como 2023.")
      .transform((year) => (year ? Number(year) : null)),
  }),
  toForm: (value) => ({
    name: value.name,
    issuer: value.issuer ?? "",
    year: value.year ? String(value.year) : "",
  }),
  emptyForm: { name: "", issuer: "", year: "" },
  describe: (value) => ({
    title: value.name,
    subtitle: [value.issuer, value.year].filter(Boolean).join(" · "),
  }),
};
