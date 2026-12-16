import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export function PrototypeControls({ current, children }: { current: string; children: ReactNode }) {
  return (
    <details className="group mx-auto mb-8 max-w-3xl rounded-2xl bg-muted">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-5 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
        <span>Protótipo: {current}</span>
        <span className="flex items-center gap-2">
          Trocar
          <ChevronDown aria-hidden="true" className="size-5 group-open:rotate-180" />
        </span>
      </summary>
      <div className="px-5 pb-5">
        <p className="text-sm leading-5 text-muted-foreground">
          Estes controles não fazem parte da tela. Nada é gravado.
        </p>
        {children}
      </div>
    </details>
  );
}
