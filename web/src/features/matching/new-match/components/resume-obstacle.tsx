import type { ResumeObstacle as Obstacle } from "@/features/resumes/resume-choice";
import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";

const texts: Record<Obstacle, { title: string; description: string; action: string }> = {
  "none-sent": {
    title: "Envie um currículo primeiro",
    description: "A análise compara a vaga com um currículo que você já conferiu.",
    action: "Enviar currículo",
  },
  "to-review": {
    title: "Falta conferir seu currículo",
    description: "Confirme os dados que o Rumo leu. Depois disso, dá para analisar vagas com eles.",
    action: "Revisar dados",
  },
  importing: {
    title: "Seu currículo ainda está sendo lido",
    description: "Quando a leitura terminar, confira os dados para analisar uma vaga.",
    action: "Acompanhar a leitura",
  },
  "import-failed": {
    title: "A leitura do seu currículo não terminou",
    description: "Tente ler o arquivo de novo ou envie outro currículo.",
    action: "Ver currículos",
  },
};

export function ResumeObstacle({ obstacle, href }: { obstacle: Obstacle; href: string }) {
  const { title, description, action } = texts[obstacle];
  return (
    <GuidedEmptyState title={title} description={description} action={{ label: action, href }} />
  );
}
