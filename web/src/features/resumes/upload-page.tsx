"use client";

import { useMutation } from "@tanstack/react-query";
import { CircleAlert, Loader2, RotateCw, Upload } from "lucide-react";
import { type DragEvent, useEffect, useRef, useState } from "react";

import { BackLink } from "@/shared/components/back-link";
import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import { FollowLink } from "@/shared/executions/components/follow-link";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { ChosenFile } from "./components/chosen-file";
import { ACCEPTED_FILES, fileProblem, formatFileSize, needsAnotherFile } from "./upload-file";

type UploadPageProps = {
  /** Settles when the resume was accepted and the next screen is on its way. */
  upload: (file: File) => Promise<unknown>;
  back: { href: string; label: string };
};

/** A file dropped beside the area would otherwise replace the page in the browser. */
function useIgnoreDropsOutside() {
  useEffect(() => {
    const ignore = (event: globalThis.DragEvent) => event.preventDefault();
    window.addEventListener("dragover", ignore);
    window.addEventListener("drop", ignore);
    return () => {
      window.removeEventListener("dragover", ignore);
      window.removeEventListener("drop", ignore);
    };
  }, []);
}

export function UploadPage({ upload, back }: UploadPageProps) {
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const sending = useMutation({ mutationFn: upload });
  useIgnoreDropsOutside();

  const isSending = sending.isPending || sending.isSuccess;
  const errorMessage = problem ?? sending.error?.message ?? null;
  const mustReplace = needsAnotherFile(sending.error);

  useEffect(() => {
    if (file) submitRef.current?.focus();
  }, [file]);

  function choose(files: FileList | null) {
    if (isSending || !files || files.length === 0) return;
    sending.reset();
    const found = files.length > 1 ? "Envie um currículo por vez." : fileProblem(files[0]);
    setProblem(found);
    setFile(found ? null : files[0]);
  }

  function openPicker() {
    inputRef.current?.click();
  }

  function handleDragLeave(event: DragEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setIsDragging(false);
    choose(event.dataTransfer.files);
  }

  function dumoState() {
    if (isSending || isDragging) return "processing";
    return errorMessage ? "error" : "idle";
  }

  return (
    <div className="mx-auto max-w-2xl">
      <BackLink {...back} />

      <h1 className="mt-2 text-3xl leading-10 font-extrabold">Envie seu currículo</h1>
      <p className="mt-2 text-lg leading-7 text-pretty text-muted-foreground">
        O Rumo lê o arquivo e organiza seus dados em seções. Você confere e corrige tudo antes de
        comparar com uma vaga.
      </p>

      <section
        aria-label="Arquivo do currículo"
        onDragOver={(event) => {
          event.preventDefault();
          if (!isSending) setIsDragging(true);
        }}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "mt-8 flex min-h-96 flex-col items-center justify-center gap-6 rounded-3xl border-2 border-dashed px-4 py-8 text-center transition-colors duration-200 sm:px-10",
          isDragging
            ? "border-primary bg-brand-100"
            : errorMessage
              ? "border-danger bg-danger-bg/40"
              : "border-brand-200 bg-brand-50/60",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_FILES}
          aria-label="Arquivo do currículo"
          hidden
          onChange={(event) => {
            choose(event.target.files);
            // Without this, choosing the same file again would not fire a change.
            event.target.value = "";
          }}
        />

        <AnimatedDumo state={dumoState()} className="w-28 sm:w-32" />

        {file ? (
          <div className="w-full max-w-md">
            <ChosenFile
              file={file}
              onReplace={mustReplace ? undefined : openPicker}
              isSending={isSending}
            />
          </div>
        ) : (
          <div>
            <p className="font-heading text-xl leading-7 font-bold pointer-coarse:hidden">
              {isDragging ? "Solte o arquivo aqui" : "Arraste seu currículo para cá"}
            </p>
            <p className="hidden font-heading text-xl leading-7 font-bold pointer-coarse:block">
              Escolha o arquivo do currículo
            </p>
            <p id="upload-hint" className="mt-1 leading-6 text-balance text-muted-foreground">
              PDF ou DOCX, até 5 MB. No PDF, até 5 páginas.
            </p>
          </div>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="flex max-w-md items-start gap-2 text-left leading-6 font-medium text-danger"
          >
            <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={1.75} />
            <span>
              {errorMessage}
              {!problem && <FollowLink error={sending.error} />}
            </span>
          </p>
        )}

        {file && !mustReplace ? (
          <Button
            ref={submitRef}
            size="lg"
            onClick={isSending ? undefined : () => sending.mutate(file)}
            aria-disabled={isSending}
            className="w-full max-w-md"
          >
            {isSending ? (
              <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
            ) : sending.isError ? (
              <RotateCw aria-hidden="true" />
            ) : null}
            {isSending ? "Enviando..." : sending.isError ? "Tentar de novo" : "Enviar currículo"}
          </Button>
        ) : (
          <Button
            size="lg"
            onClick={openPicker}
            aria-describedby={file ? undefined : "upload-hint"}
            className="w-full max-w-md sm:w-auto"
          >
            <Upload aria-hidden="true" />
            {mustReplace ? "Escolher outro arquivo" : "Escolher arquivo"}
          </Button>
        )}

        <p aria-live="polite" className="sr-only">
          {isSending
            ? "Enviando o currículo."
            : file && !errorMessage
              ? `Arquivo ${file.name} escolhido, ${formatFileSize(file.size)}.`
              : ""}
        </p>
      </section>
    </div>
  );
}

export function UploadPageSkeleton() {
  return (
    <div role="status" aria-label="Carregando o envio do currículo" className="mx-auto max-w-2xl">
      <Skeleton className="h-11 w-40" />
      <Skeleton className="mt-2 h-10 w-72 max-w-full" />
      <Skeleton className="mt-2 h-14 w-full" />
      <Skeleton className="mt-8 h-96 w-full rounded-3xl" />
    </div>
  );
}
