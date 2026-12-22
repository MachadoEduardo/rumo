import { ResumeObstacleNotice } from "@/features/resumes/components/resume-obstacle-notice";
import type { ResumeObstacle as Obstacle } from "@/features/resumes/resume-choice";

const descriptions: Record<Obstacle, string> = {
  "none-sent": "A análise compara a vaga com um currículo que você já conferiu.",
  "to-review": "Confirme os dados que o Rumo leu. Depois disso, dá para analisar vagas com eles.",
  importing: "Quando a leitura terminar, confira os dados para analisar uma vaga.",
  "import-failed": "Tente ler o arquivo de novo ou envie outro currículo.",
};

export function ResumeObstacle({ obstacle, href }: { obstacle: Obstacle; href: string }) {
  return <ResumeObstacleNotice obstacle={obstacle} href={href} descriptions={descriptions} />;
}
