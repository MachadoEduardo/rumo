import { TriangleAlert } from "lucide-react";

import type { DraftWarning } from "../review-draft";

type WarningNotesProps = {
  warnings: DraftWarning[];
  onDismiss: (warning: DraftWarning) => void;
};

export function WarningNotes({ warnings, onDismiss }: WarningNotesProps) {
  return warnings.map((warning) => (
    <div
      key={warning.id}
      className="mt-3 flex flex-wrap items-center justify-between gap-x-3 rounded-xl bg-warning-bg py-1 pr-1 pl-3 text-warning"
    >
      <p className="flex min-w-0 flex-1 basis-48 items-start gap-2 py-2 text-sm leading-5 font-medium">
        <TriangleAlert aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
        {warning.message}
      </p>
      <button
        type="button"
        onClick={() => onDismiss(warning)}
        className="ml-4 h-11 rounded-lg px-3 text-sm font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        Manter assim
      </button>
    </div>
  ));
}
