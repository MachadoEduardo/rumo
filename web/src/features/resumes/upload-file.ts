import { isApiError } from "@/shared/lib/api-client";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const FILE_TYPES = [
  { extension: ".pdf", mimeType: "application/pdf", label: "PDF" },
  {
    extension: ".docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    label: "DOCX",
  },
];

export const ACCEPTED_FILES = FILE_TYPES.flatMap((type) => [type.extension, type.mimeType]).join(
  ",",
);

type FileDescription = Pick<File, "name" | "size">;

export function fileTypeLabel(file: FileDescription): string | null {
  const name = file.name.toLowerCase();
  return FILE_TYPES.find((type) => name.endsWith(type.extension))?.label ?? null;
}

/** What can be known before sending. The API checks the content again. */
export function fileProblem(file: FileDescription): string | null {
  if (!fileTypeLabel(file)) return "Envie o currículo em PDF ou DOCX.";
  if (file.size > MAX_FILE_SIZE) return "O arquivo passa de 5 MB. Envie uma versão menor.";
  return null;
}

const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const NO_BREAK_SPACE = "\u00a0";

export function formatFileSize(bytes: number): string {
  const kilobytes = bytes / 1024;
  if (kilobytes < 1000) return `${Math.max(Math.round(kilobytes), 1)}${NO_BREAK_SPACE}KB`;
  return `${decimal.format(kilobytes / 1024)}${NO_BREAK_SPACE}MB`;
}

const FILE_ERROR_CODES = [
  "file_too_large",
  "unsupported_file_type",
  "too_many_pages",
  "unreadable_file",
];

/** True when sending the same file again can only fail the same way. */
export function needsAnotherFile(error: unknown): boolean {
  return isApiError(error) && FILE_ERROR_CODES.includes(error.code);
}
