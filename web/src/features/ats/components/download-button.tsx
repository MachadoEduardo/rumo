"use client";

import { Download, LoaderCircle } from "lucide-react";

import { Button } from "@/shared/ui/button";

import { useDownloadAtsFile } from "../hooks/use-download-ats-file";

export function DownloadButton({ resumeId }: { resumeId: string }) {
  const downloading = useDownloadAtsFile(resumeId);

  return (
    <Button
      size="lg"
      // Not `disabled`, which would take the focus away from the keyboard.
      aria-disabled={downloading.isPending}
      onClick={downloading.isPending ? undefined : () => downloading.mutate()}
      className="w-full"
    >
      {downloading.isPending ? (
        <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
      ) : (
        <Download aria-hidden="true" />
      )}
      {downloading.isPending ? "Baixando..." : "Baixar DOCX"}
    </Button>
  );
}
