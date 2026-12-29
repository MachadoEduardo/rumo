import { DemoRestart } from "@/features/auth/components/demo-restart";
import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";

import type { ResumeObstacle } from "../resume-choice";

const texts: Record<ResumeObstacle, { title: string; action: string }> = {
  "to-review": { title: "Falta conferir seu currículo", action: "Revisar dados" },
  importing: { title: "Seu currículo ainda está sendo lido", action: "Acompanhar a leitura" },
  "import-failed": { title: "A leitura do seu currículo não terminou", action: "Ver currículos" },
  "none-sent": { title: "Envie um currículo primeiro", action: "Enviar currículo" },
};

type ResumeObstacleNoticeProps = {
  obstacle: ResumeObstacle;
  href: string;
  /** What each page needs the resume for. */
  descriptions: Record<ResumeObstacle, string>;
};

export function ResumeObstacleNotice({ obstacle, href, descriptions }: ResumeObstacleNoticeProps) {
  if (IS_DEMO_MODE && obstacle === "none-sent") {
    return <DemoRestart title="O currículo de exemplo foi excluído" />;
  }
  const { title, action } = texts[obstacle];
  return (
    <GuidedEmptyState
      title={title}
      description={descriptions[obstacle]}
      action={{ label: action, href }}
    />
  );
}
