import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DownloadButtons } from "./components/download-buttons";

function startDownload(client: QueryClient, mutationKey: string[]) {
  const download = client
    .getMutationCache()
    .build(client, { mutationKey, mutationFn: () => new Promise(() => {}), networkMode: "always" });
  void download.execute(undefined);
}

function openButtons(client: QueryClient): string {
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(DownloadButtons, { resumeId: "resume-1" }),
    ),
  );
}

describe("coming back to the page during a download", () => {
  it("still says that the file is on its way, only in its own button", () => {
    const client = new QueryClient();
    startDownload(client, ["download-ats-file", "resume-1", "docx"]);

    const buttons = openButtons(client);

    expect(buttons).toContain("Baixando...");
    expect(buttons).not.toContain("Baixar DOCX");
    expect(buttons).toContain("Baixar PDF");
  });

  it("does not mix it with the download of another resume", () => {
    const client = new QueryClient();
    startDownload(client, ["download-ats-file", "resume-2", "docx"]);

    expect(openButtons(client)).toContain("Baixar DOCX");
  });
});
