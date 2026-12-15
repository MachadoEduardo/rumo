import type { ResumeContent } from "../resume-content";

export const resumeWithWarnings: ResumeContent = {
  personal_information: {
    name: "Marina Duarte",
    email: "marina.duarte@example.com",
    phone: "(41) 90000-0101",
    location: "Curitiba, PR",
    links: ["https://github.com/example-marina"],
  },
  summary:
    "Desenvolvedora back-end com 5 anos de experiência em APIs com Python, bancos relacionais e testes automatizados.",
  experiences: [
    {
      company: "Cooperativa Horizonte Fictício",
      role: "Desenvolvedora Back-end Pleno",
      start_date: "2022-03",
      end_date: null,
      description: [
        "Desenvolvi 14 endpoints em FastAPI para o aplicativo de crédito, usados por 30 mil associados.",
        "Reduzi de 900 ms para 200 ms a consulta de extratos com índices no PostgreSQL.",
        "Criei a fila de envio de notificações com Redis.",
      ],
    },
    {
      company: "Estúdio Araucária Exemplo",
      role: "Desenvolvedora Júnior",
      start_date: "2022-07",
      end_date: "2022-02",
      description: [
        "Mantive sistemas internos em Django e escrevi testes com pytest.",
        "Participei das revisões de código da equipe de 6 pessoas.",
      ],
    },
    {
      company: "Loja Pinheiro Fictícia",
      role: "Estagiária de TI",
      start_date: null,
      end_date: "2019-06",
      description: ["Dei suporte aos computadores da loja."],
    },
  ],
  projects: [
    {
      name: "Controle de gastos",
      description: ["Criei uma API para registrar gastos por categoria, com testes automatizados."],
      technologies: ["Python", "FastAPI", "Docker"],
      link: "https://github.com/example-marina/controle-de-gastos",
    },
  ],
  education: [
    {
      institution: "Universidade Fictícia do Paraná",
      course: "Ciência da Computação",
      level: "undergraduate",
      start_date: "2015",
      end_date: "2019",
    },
  ],
  skills: [
    { name: "Python", category: "technical", evidence: "project" },
    { name: "FastAPI", category: "technical", evidence: "experience" },
    { name: "Django", category: "technical", evidence: "experience" },
    { name: "PostgreSQL", category: "technical", evidence: "experience" },
    { name: "Redis", category: "technical", evidence: "experience" },
    { name: "pytest", category: "technical", evidence: "experience" },
    { name: "Docker", category: "technical", evidence: "project" },
    { name: "Git", category: "technical", evidence: "explicitly_listed" },
    { name: "Kubernetes", category: "technical", evidence: "explicitly_listed" },
    { name: "kubernetes", category: "technical", evidence: "explicitly_listed" },
  ],
  languages: [
    { name: "Inglês", level: "advanced" },
    { name: "Espanhol", level: "basic" },
  ],
  certifications: [{ name: "Fundamentos de Nuvem", issuer: "Instituto Exemplo", year: 2023 }],
  extraction_warnings: [
    { field: "experiences.1.end_date", message: "A data de fim é anterior à de início." },
    { field: "experiences.2.start_date", message: "Não encontramos a data de início." },
    { field: "skills.9", message: 'A competência "kubernetes" aparece mais de uma vez.' },
  ],
};

export const resumeWithoutWarnings: ResumeContent = {
  ...resumeWithWarnings,
  experiences: [
    resumeWithWarnings.experiences[0],
    { ...resumeWithWarnings.experiences[1], start_date: "2019-07" },
  ],
  skills: resumeWithWarnings.skills.slice(0, 9),
  extraction_warnings: [],
};

export const almostEmptyResume: ResumeContent = {
  personal_information: { name: null, email: null, phone: null, location: null, links: [] },
  summary: null,
  experiences: [],
  projects: [],
  education: [],
  skills: [],
  languages: [],
  certifications: [],
  extraction_warnings: [
    { field: "personal_information.name", message: "Não encontramos seu nome no arquivo." },
  ],
};
