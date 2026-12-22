"use client";

import { Download, EllipsisVertical, FileCheck, LoaderCircle, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

import { useFileDownload } from "@/shared/hooks/use-file-download";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

import { downloadUploadedFile, type ResumeSummary } from "../api";

type ResumeMenuProps = {
  resume: ResumeSummary;
  onDelete: (menuButton: HTMLElement | null) => void;
};

export function ResumeMenu({ resume, onDelete }: ResumeMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { download, isDownloading } = useFileDownload(["download-uploaded-file", resume.id], () =>
    downloadUploadedFile(resume.id),
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        ref={triggerRef}
        aria-label={`Opções de ${resume.title}${isDownloading ? ", baixando o arquivo" : ""}`}
        className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 data-[state=open]:bg-muted"
      >
        {/* The menu closes on the click, so its button is what shows the download going on. */}
        {isDownloading ? (
          <LoaderCircle
            aria-hidden="true"
            className="size-5 animate-spin motion-reduce:animate-none"
          />
        ) : (
          <EllipsisVertical aria-hidden="true" className="size-5" strokeWidth={1.75} />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-64">
        {resume.status === "confirmed" && (
          <DropdownMenuItem asChild>
            <Link href={`/ats/${resume.id}`}>
              <FileCheck aria-hidden="true" strokeWidth={1.75} />
              Baixar em formato ATS
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem disabled={isDownloading} onSelect={download}>
          <Download aria-hidden="true" strokeWidth={1.75} />
          {isDownloading ? "Baixando..." : "Baixar arquivo enviado"}
        </DropdownMenuItem>
        {resume.status === "importing" ? (
          <DropdownMenuLabel className="leading-6 text-muted-foreground">
            Espere a leitura terminar para excluir.
          </DropdownMenuLabel>
        ) : (
          <DropdownMenuItem variant="danger" onSelect={() => onDelete(triggerRef.current)}>
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
            Excluir currículo
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
