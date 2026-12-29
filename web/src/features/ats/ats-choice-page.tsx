import { ChevronRight, Upload } from "lucide-react";
import Link from "next/link";

import type { ResumeSummary } from "@/features/resumes/api";
import { ResumeObstacleNotice } from "@/features/resumes/components/resume-obstacle-notice";
import {
  confirmedResumes,
  resumeObstacle,
  type ResumeObstacle,
  type ResumeOption,
} from "@/features/resumes/resume-choice";
import { withReturnPath } from "@/features/resumes/return-path";
import { PageTitle } from "@/shared/components/page-title";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { formatDay } from "@/shared/lib/format-day";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { ATS_PATH } from "./api";

const obstacleDescriptions: Record<ResumeObstacle, string> = {
  "to-review": "Confirme os dados que o Rumo leu. O arquivo em formato ATS é feito com eles.",
  importing: "Quando a leitura terminar, confira os dados para baixar o arquivo.",
  "import-failed": "Tente ler o arquivo de novo ou envie outro currículo.",
  "none-sent": "O arquivo em formato ATS é feito com os dados que você conferir.",
};

type AtsChoicePageProps = {
  /** Undefined while loading. */
  resumes: ResumeSummary[] | undefined;
};

function ResumeOptions({ resumes }: { resumes: ResumeOption[] }) {
  return (
    <ul className="grid gap-2">
      {resumes.map(({ id, title, confirmed_at }) => (
        <li key={id}>
          <Link
            href={`${ATS_PATH}/${id}`}
            className="flex min-h-18 items-center gap-3 rounded-xl border border-input bg-card px-4 py-3 transition-colors outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 leading-6 font-semibold [overflow-wrap:anywhere]">
                {title}
              </span>
              <span className="block text-sm leading-5 text-muted-foreground">
                Confirmado em {formatDay(confirmed_at)}
              </span>
            </span>
            <ChevronRight
              aria-hidden="true"
              className="size-5 shrink-0 text-muted-foreground"
              strokeWidth={1.75}
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ResumeOptionsSkeleton() {
  return (
    <div role="status" aria-label="Carregando seus currículos" className="grid gap-2">
      {[0, 1, 2].map((row) => (
        <Skeleton key={row} className="h-18 rounded-xl" />
      ))}
    </div>
  );
}

export function AtsChoicePage({ resumes }: AtsChoicePageProps) {
  const confirmed = resumes && confirmedResumes(resumes);
  const title = <PageTitle>Currículo ATS</PageTitle>;

  if (resumes && confirmed?.length === 0) {
    const { obstacle, href } = resumeObstacle(resumes);
    // The list of resumes has nothing to come back from.
    const noticeHref = obstacle === "import-failed" ? href : withReturnPath(href, ATS_PATH);
    return (
      <div className="mx-auto max-w-2xl">
        {title}
        <div className="mt-6">
          <ResumeObstacleNotice
            obstacle={obstacle}
            href={noticeHref}
            descriptions={obstacleDescriptions}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      {title}
      <p className="mt-2 text-lg leading-7 text-pretty text-muted-foreground">
        Escolha um currículo para baixar em um formato que os sistemas de triagem leem com mais
        facilidade.
      </p>
      <div className="mt-6">
        {confirmed ? <ResumeOptions resumes={confirmed} /> : <ResumeOptionsSkeleton />}
      </div>
      {!IS_DEMO_MODE && confirmed && (
        <Button asChild variant="ghost" className="mt-2 px-4 text-brand-700">
          <Link href={withReturnPath("/curriculos/novo", ATS_PATH)}>
            <Upload aria-hidden="true" />
            Enviar outro currículo
          </Link>
        </Button>
      )}
    </div>
  );
}
