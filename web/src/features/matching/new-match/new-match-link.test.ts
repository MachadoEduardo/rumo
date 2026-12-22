import { describe, expect, it } from "vitest";

import { newMatchLink } from "./new-match-link";

describe("the way from a resume to the new analysis", () => {
  it("takes the resume along", () => {
    expect(newMatchLink("resume-1", null)).toEqual({
      href: "/analises/nova?curriculo=resume-1",
      label: "Analisar uma vaga",
    });
  });

  it("continues the analysis when there is a job text waiting", () => {
    const draft = { ownerId: "user-1", description: "Vaga de backend" };

    expect(newMatchLink("resume-1", draft)).toEqual({
      href: "/analises/nova?curriculo=resume-1",
      label: "Continuar a análise",
    });
  });

  it("goes back to the job that was already saved", () => {
    const draft = { ownerId: "user-1", description: "", jobId: "job-1" };

    expect(newMatchLink("resume-1", draft)).toEqual({
      href: "/analises/nova?curriculo=resume-1&vaga=job-1",
      label: "Continuar a análise",
    });
  });

  it("keeps the chosen resume over the one of the text being fixed", () => {
    const draft = { ownerId: "user-1", description: "Vaga", resumeId: "resume-2" };

    expect(newMatchLink("resume-1", draft).href).toBe("/analises/nova?curriculo=resume-1");
  });
});
