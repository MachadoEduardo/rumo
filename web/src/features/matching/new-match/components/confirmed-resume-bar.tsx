import { ArrowRight, CircleCheck } from "lucide-react";

import { Button } from "@/shared/ui/button";

type ConfirmedResumeBarProps = {
  /** There is a job text waiting for this resume. */
  hasDraft: boolean;
  onContinue: () => void;
};

/** What the bar at the end of the resume review becomes once the data is confirmed. */
export function ConfirmedResumeBar({ hasDraft, onContinue }: ConfirmedResumeBarProps) {
  return (
    <div className="sticky bottom-0 z-30 -mx-5 mt-6 border-t border-border bg-background/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:mx-0 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-0">
      <p className="flex items-center gap-2 text-sm leading-5 text-muted-foreground max-sm:mb-2 max-sm:justify-center">
        <CircleCheck aria-hidden="true" className="size-5 text-success" strokeWidth={1.75} />
        Dados confirmados.
      </p>
      <Button size="lg" onClick={onContinue} className="w-full sm:w-auto">
        {hasDraft ? "Continuar a análise" : "Analisar uma vaga"}
        <ArrowRight aria-hidden="true" />
      </Button>
    </div>
  );
}
