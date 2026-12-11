import { ArrowRight, Check, CircleHelp, Pencil } from "lucide-react";

import { cn } from "@/shared/lib/utils";

import {
  requirementStatusStyles,
  type RequirementStatus,
} from "@/shared/components/diagnosis/requirement-badge";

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

export function ReviewVisual() {
  return (
    <div aria-hidden="true" className="flex flex-wrap gap-1.5">
      {["SQL", "Power BI"].map((skill) => (
        <span
          key={skill}
          className="inline-flex items-center gap-1 rounded-full bg-success-bg px-2.5 py-1 text-xs font-semibold text-success"
        >
          <Check className="size-3.5" strokeWidth={2} />
          {skill}
        </span>
      ))}
      <span className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-card px-2.5 py-1 text-xs font-semibold text-brand-700">
        <Pencil className="size-3.5" strokeWidth={2} />
        Excel avançado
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
        <strong className="font-semibold">Incerto:</strong> cita AWS, mas sem projeto que mostre o
        uso.
      </span>
    </p>
  );
}

export function NextStepsVisual() {
  return (
    <div aria-hidden="true" className="flex flex-wrap gap-1.5">
      {["Estudar Spark", "Projeto com AWS"].map((step) => (
        <span
          key={step}
          className="rounded-full border border-dashed border-input px-2.5 py-1 text-xs font-medium text-muted-foreground"
        >
          {step}
        </span>
      ))}
    </div>
  );
}
