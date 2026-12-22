import type { DownloadedFile } from "@/shared/lib/api-client";

const RELEASE_DELAY_MS = 60_000;

/** Browsers only save something fetched by the page through a link that points to it. */
export function saveFile({ name, content }: DownloadedFile) {
  const url = URL.createObjectURL(content);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Safari still reads the address after the click.
  setTimeout(() => URL.revokeObjectURL(url), RELEASE_DELAY_MS);
}
