import type { ResumeObstacle } from "@/features/resumes/resume-choice";
import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";

const texts: Record<ResumeObstacle, { title: string; description: string; action: string }> = {
  "to-review": {
    title: "Falta conferir seu currículo",
    description: "Confirme os dados que o Rumo leu. O arquivo em formato ATS é feito com eles.",
    action: "Revisar dados",
  },
  importing: {
    title: "Seu currículo ainda está sendo lido",
    description: "Quando a leitura terminar, confira os dados para baixar o arquivo.",
    action: "Acompanhar a leitura",
  },
  "import-failed": {
    title: "A leitura do seu currículo não terminou",
    description: "Tente ler o arquivo de novo ou envie outro currículo.",
    action: "Ver currículos",
  },
  "none-sent": {
    title: "Envie um currículo primeiro",
    description: "O arquivo em formato ATS é feito com os dados que você conferir.",
    action: "Enviar currículo",
  },
};

type AtsResumeObstacleProps = { obstacle: ResumeObstacle; href: string };

export function AtsResumeObstacle({ obstacle, href }: AtsResumeObstacleProps) {
  const { title, description, action } = texts[obstacle];
  return (
    <GuidedEmptyState title={title} description={description} action={{ label: action, href }} />
  );
}
