import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import { cn } from "@/shared/lib/utils";

import { RequirementBadge, type RequirementStatus } from "./requirement-badge";
import { ScoreRing } from "./score-ring";

type ExampleRequirement = {
  name: string;
  status: RequirementStatus;
  evidence: string;
};

const exampleRequirements: ExampleRequirement[] = [
  {
    name: "SQL avançado",
    status: "met",
    evidence: "“Criei consultas em SQL para 12 painéis de vendas.”",
  },
  {
    name: "Power BI",
    status: "met",
    evidence: "“Mantenho 8 relatórios usados pela diretoria comercial.”",
  },
  {
    name: "Python para ETL",
    status: "partial",
    evidence: "Aparece nas habilidades, sem projeto que mostre o uso.",
  },
  {
    name: "AWS (diferencial)",
    status: "missing",
    evidence: "Não encontrado no currículo.",
  },
];

const evidenceBorder: Record<RequirementStatus, string> = {
  met: "border-success/40",
  partial: "border-warning/40",
  missing: "border-danger/40",
};

type ResultMockupProps = {
  showDumo?: boolean;
  className?: string;
};

export function ResultMockup({ showDumo = true, className }: ResultMockupProps) {
  return (
    <div className={cn("relative mx-auto w-full max-w-md", className)}>
      <div
        aria-hidden="true"
        className="absolute inset-0 translate-x-5 translate-y-4 rotate-3 rounded-2xl bg-brand-100 blur-[2px]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 translate-x-2 translate-y-1 rotate-[1.5deg] rounded-2xl border border-brand-100 bg-brand-50"
      />

      {showDumo && (
        <AnimatedDumo className="absolute -top-16 left-0 z-10 w-28 sm:-left-8 sm:w-32" />
      )}

      <figure className="relative rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <figcaption className="sr-only">Exemplo de diagnóstico com dados fictícios</figcaption>

        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Vaga</p>
            <p className="font-heading text-lg leading-6 font-bold">Analista de BI Pleno</p>
          </div>
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
            Exemplo
          </span>
        </div>

        <div className="mt-5 flex items-center gap-4 rounded-xl bg-surface p-4">
          <ScoreRing score={71} band="average" />
          <div>
            <p className="font-heading text-lg leading-6 font-bold">Aderência média</p>
            <p className="text-sm text-muted-foreground">
              2 requisitos atendidos, 1 parcial e 1 diferencial ausente
            </p>
          </div>
        </div>

        <ul className="mt-2 divide-y divide-border">
          {exampleRequirements.map((requirement) => (
            <li key={requirement.name} className="py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">{requirement.name}</span>
                <RequirementBadge status={requirement.status} />
              </div>
              <p
                className={cn(
                  "mt-1.5 border-l-2 pl-3 text-sm text-muted-foreground",
                  evidenceBorder[requirement.status],
                )}
              >
                {requirement.evidence}
              </p>
            </li>
          ))}
        </ul>
      </figure>
    </div>
  );
}
