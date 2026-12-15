import { ArrowRight, CircleHelp, CodeXml } from "lucide-react";

import { cn } from "@/shared/lib/utils";

import {
  requirementStatusStyles,
  type RequirementStatus,
} from "@/shared/components/diagnosis/requirement-badge";
import { Button } from "@/shared/ui/button";

import { REPOSITORY_HREF } from "../../landing-links";

const formulaStatuses: RequirementStatus[] = ["met", "met", "met", "partial"];

export function ScoreFormulaVisual() {
  return (
    <div aria-hidden="true" className="flex items-center gap-1.5">
      {formulaStatuses.map((status, index) => {
        const { icon: Icon, text, background } = requirementStatusStyles[status];
        return (
          <span key={index} className={cn("rounded-full p-1", background, text)}>
            <Icon className="size-4" strokeWidth={1.75} />
          </span>
        );
      })}
      <ArrowRight className="mx-1 size-4 text-muted-foreground" strokeWidth={1.75} />
      <span className="rounded-full bg-success-bg px-2.5 py-0.5 font-heading font-extrabold text-success">
        88
      </span>
    </div>
  );
}

export function UncertainVisual() {
  return (
    <p
      aria-hidden="true"
      className="inline-flex items-start gap-1.5 rounded-xl bg-warning-bg px-3 py-2 text-xs leading-4 text-warning"
    >
      <CircleHelp className="size-4 shrink-0" strokeWidth={1.75} />
      <span>
        <strong className="font-semibold">Incerto:</strong> o trecho citado na análise não foi
        encontrado no currículo.
      </span>
    </p>
  );
}

export function RepositoryLink() {
  return (
    <Button variant="outline" asChild>
      <a href={REPOSITORY_HREF} target="_blank" rel="noreferrer">
        <CodeXml aria-hidden="true" />
        Ver o código
        <span className="sr-only">(abre em nova aba)</span>
      </a>
    </Button>
  );
}
