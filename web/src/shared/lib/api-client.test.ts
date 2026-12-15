import { afterEach, describe, expect, it, vi } from "vitest";

import { apiRequest } from "./api-client";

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
