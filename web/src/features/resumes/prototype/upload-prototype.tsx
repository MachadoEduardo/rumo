"use client";

import { useState } from "react";

import { ApiError, NetworkError } from "@/shared/lib/api-client";
import { Button } from "@/shared/ui/button";

import { UploadPage } from "../upload-page";
import { SimulatedImport } from "./simulated-import";

const SEND_MS = 1500;

const sampleFiles = [
  { label: "PDF válido", name: "curriculo-ana-ribeiro.pdf", size: 248 * 1024 },
  { label: "DOCX válido", name: "curriculo-ana-ribeiro.docx", size: 96 * 1024 },
  { label: "PDF de 7 MB", name: "portfolio-completo.pdf", size: 7 * 1024 * 1024 },
  { label: "Imagem JPG", name: "foto-do-curriculo.jpg", size: 900 * 1024 },
];

const answers: { label: string; error: () => Error | null }[] = [
  { label: "Aceita o envio", error: () => null },
  {
    label: "PDF longo demais",
    error: () =>
      new ApiError(
        422,
        "too_many_pages",
        "O PDF tem mais de 5 páginas. Envie uma versão mais curta.",
      ),
  },
  {
    label: "Arquivo com senha",
    error: () =>
      new ApiError(
        422,
        "unreadable_file",
        "Não deu para abrir o arquivo. Confira se ele abre no seu computador e se não tem senha.",
      ),
  },
  {
    label: "Outra leitura em andamento",
    error: () =>
      new ApiError(
        409,
        "execution_in_progress",
        "Já há uma leitura ou análise em andamento. Espere ela terminar e tente de novo.",
      ),
  },
  {
    label: "Servidor sem espaço para o arquivo",
    error: () =>
      new ApiError(
        503,
        "storage_unavailable",
        "Não deu para guardar o arquivo agora. Tente de novo em instantes.",
      ),
  },
  { label: "Sem conexão", error: () => new NetworkError() },
];

/** Goes through the screen's own file input, so the prototype tests the real path. */
function chooseSample({ name, size }: { name: string; size: number }) {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) return;
  const transfer = new DataTransfer();
  transfer.items.add(new File([new Uint8Array(size)], name));
  input.files = transfer.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

export function UploadPrototype() {
  const [answer, setAnswer] = useState(answers[0]);
  const [sentTitle, setSentTitle] = useState<string | null>(null);

  async function simulateUpload(file: File) {
    await new Promise((resolve) => setTimeout(resolve, SEND_MS));
    const error = answer.error();
    if (error) throw error;
    setSentTitle(file.name.replace(/\.[^.]+$/, ""));
  }

  return (
    <>
      {sentTitle ? (
        <SimulatedImport resumeTitle={sentTitle} />
      ) : (
        <UploadPage upload={simulateUpload} backHref="/prototipos/curriculos/novo" />
      )}

      <aside
        aria-labelledby="prototype-title"
        className="mx-auto mt-16 max-w-2xl rounded-2xl bg-muted p-5"
      >
        <h2 id="prototype-title" className="text-lg leading-6 font-bold">
          Controles do protótipo
        </h2>
        <p className="mt-1 text-sm leading-5 text-muted-foreground">
          Servem para testar e não fazem parte da tela. Nenhum arquivo sai do seu navegador.
        </p>

        {sentTitle ? (
          <Button variant="outline" onClick={() => setSentTitle(null)} className="mt-4">
            Voltar ao envio
          </Button>
        ) : (
          <>
            <h3 className="mt-5 font-sans text-sm leading-5 font-semibold">Arquivo de teste</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {sampleFiles.map((sample) => (
                <Button key={sample.label} variant="outline" onClick={() => chooseSample(sample)}>
                  {sample.label}
                </Button>
              ))}
            </div>

            <h3 className="mt-5 font-sans text-sm leading-5 font-semibold">
              Resposta do servidor ao enviar
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {answers.map((option) => (
                <Button
                  key={option.label}
                  variant={option === answer ? "default" : "outline"}
                  aria-pressed={option === answer}
                  onClick={() => setAnswer(option)}
                  className="h-auto min-h-11 whitespace-normal"
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </>
        )}
      </aside>
    </>
  );
}
