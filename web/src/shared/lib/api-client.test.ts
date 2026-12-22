import { afterEach, describe, expect, it, vi } from "vitest";

import { apiDownload, apiRequest } from "./api-client";

function stubFetch() {
  const fetchStub = vi.fn<typeof fetch>(async () => Response.json({ ok: true }));
  vi.stubGlobal("fetch", fetchStub);
  return () => fetchStub.mock.calls[0][1];
}

afterEach(() => vi.unstubAllGlobals());

describe("apiRequest", () => {
  it("sends objects as JSON", async () => {
    const sent = stubFetch();
    await apiRequest("/resumes", { method: "PUT", body: { summary: null } });
    expect(sent()?.body).toBe('{"summary":null}');
    expect(sent()?.headers).toEqual({ "Content-Type": "application/json" });
  });

  it("sends a form as it is and leaves the content type to the browser", async () => {
    const sent = stubFetch();
    const form = new FormData();
    await apiRequest("/resumes", { method: "POST", body: form });
    expect(sent()?.body).toBe(form);
    expect(sent()?.headers).toBeUndefined();
  });
});

describe("apiDownload", () => {
  it("returns the file with the name chosen by the API, accents included", async () => {
    const headers = {
      "Content-Disposition": "attachment; filename*=UTF-8''Curriculo%20-%20Jo%C3%A3o.docx",
    };
    vi.stubGlobal("fetch", async () => new Response("conteudo", { headers }));

    const file = await apiDownload("/resumes/1/ats/file?format=docx");

    expect(file.name).toBe("Curriculo - João.docx");
    expect(await file.content.text()).toBe("conteudo");
  });

  it("fails with the message of the API", async () => {
    const detail = { code: "resume_not_found", message: "Não encontramos esse currículo." };
    vi.stubGlobal("fetch", async () => Response.json({ detail }, { status: 404 }));

    await expect(apiDownload("/resumes/1/ats/file?format=docx")).rejects.toMatchObject(detail);
  });
});
