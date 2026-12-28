"use client";

import { Download } from "lucide-react";

import { LoadingButton } from "@/shared/components/loading-button";
import { useFileDownload } from "@/shared/hooks/use-file-download";

import { type AtsFileFormat, downloadAtsFile } from "../api";

/** Side by side on small screens, where the second one shows only "PDF" for lack of room. */
export function DownloadButtons({ resumeId }: { resumeId: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 lg:grid-cols-1 lg:gap-3">
      <DownloadButton resumeId={resumeId} format="docx" />
      <DownloadButton resumeId={resumeId} format="pdf" />
    </div>
  );
}

function DownloadButton({ resumeId, format }: { resumeId: string; format: AtsFileFormat }) {
  const { download, isDownloading } = useFileDownload(["download-ats-file", resumeId, format], () =>
    downloadAtsFile(resumeId, format),
  );
  const isMain = format === "docx";
  const label = isDownloading ? "Baixando..." : `Baixar ${format.toUpperCase()}`;

  return (
    <LoadingButton
      size="lg"
      variant={isMain ? "default" : "outline"}
      isPending={isDownloading}
      icon={<Download aria-hidden="true" />}
      onClick={download}
      className="w-full max-lg:px-5"
    >
      <span className={isMain ? undefined : "max-lg:sr-only"}>{label}</span>
      {!isMain && (
        <span aria-hidden="true" className="lg:hidden">
          PDF
        </span>
      )}
    </LoadingButton>
  );
}
