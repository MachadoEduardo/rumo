"use client";

import { Download, LoaderCircle } from "lucide-react";

import { Button } from "@/shared/ui/button";

import { useDownloadAtsFile } from "../hooks/use-download-ats-file";

export function DownloadButton({ resumeId }: { resumeId: string }) {
  const { download, isDownloading } = useDownloadAtsFile(resumeId);

  return (
    <Button
      size="lg"
      // Not `disabled`, which would take the focus away from the keyboard.
      aria-disabled={isDownloading}
      onClick={download}
      className="w-full"
    >
      {isDownloading ? (
        <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
      ) : (
        <Download aria-hidden="true" />
      )}
      {isDownloading ? "Baixando..." : "Baixar DOCX"}
    </Button>
  );
}
