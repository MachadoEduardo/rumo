import { FileText } from "lucide-react";

import { Button } from "@/shared/ui/button";

import { fileTypeLabel, formatFileSize } from "../upload-file";

type ChosenFileProps = {
  file: File;
  onReplace?: () => void;
  isSending: boolean;
};

export function ChosenFile({ file, onReplace, isSending }: ChosenFileProps) {
  return (
    <div className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left shadow-sm sm:gap-4 sm:p-4">
      <span
        aria-hidden="true"
        className="hidden size-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-primary sm:flex"
      >
        <FileText className="size-6" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 leading-5 font-semibold [overflow-wrap:anywhere]">{file.name}</p>
        <p className="mt-0.5 text-sm leading-5 text-muted-foreground">
          {fileTypeLabel(file)} · {formatFileSize(file.size)}
        </p>
      </div>
      {onReplace && (
        <Button variant="outline" onClick={onReplace} disabled={isSending} className="px-4">
          Trocar
        </Button>
      )}
    </div>
  );
}
