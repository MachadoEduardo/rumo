import { describe, expect, it } from "vitest";

import { almostEmptyResume, resumeWithWarnings } from "../prototype/review-samples";
import { formatDate, formatPeriod, isBefore, parseTypedDate } from "./resume-dates";
import {
  createDraft,
  removeItem,
  restoreItem,
  saveItem,
  settleSaved,
  toContent,
} from "./review-draft";
import { foundSummary } from "./review-summary";
import { certificationSection, experienceSection } from "./section-definitions";

describe("review draft", () => {
  it("gives back the same content when nothing changes, without the warnings", () => {
    const draft = createDraft(resumeWithWarnings);
    expect(toContent(draft)).toEqual({ ...resumeWithWarnings, extraction_warnings: [] });
  });

  it("keeps each warning with its item after another one is removed", () => {
    const draft = removeItem(createDraft(resumeWithWarnings), "experiences", "experiences-0");
    expect(draft.warnings.map(({ itemId }) => itemId)).toEqual([
      "experiences-1",
      "experiences-2",
      "skills-9",
    ]);
  });

  it("undoes a removal in the same place, with its warning, keeping later changes", () => {
    const before = createDraft(resumeWithWarnings);
    const removed = removeItem(before, "experiences", "experiences-1");
    const changed = removeItem(removed, "languages", "languages-0");
    const restored = restoreItem(changed, before, "experiences", "experiences-1");
    expect(restored.sections.experiences.map(({ id }) => id)).toEqual([
      "experiences-0",
      "experiences-1",
      "experiences-2",
    ]);
    expect(restored.warnings).toHaveLength(3);
    expect(restored.sections.languages).toHaveLength(1);
  });

  it("takes the evidence calculated on saving and keeps the ids, so undoing still works", () => {
    const before = createDraft(resumeWithWarnings);
    const draft = removeItem(before, "skills", "skills-0");
    const content = toContent(draft);
    const [first, ...others] = content.skills;
    const settled = settleSaved(draft, {
      ...content,
      skills: [{ ...first, evidence: "education" }, ...others],
    });
    expect(settled.warnings).toEqual([]);
    expect(settled.sections.skills[0]).toEqual({
      id: "skills-1",
      value: { ...first, evidence: "education" },
    });
    expect(restoreItem(settled, before, "skills", "skills-0").sections.skills[0].id).toBe(
      "skills-0",
    );
  });

  it("settles the repetition warning when the other copy is removed, and undoes it", () => {
    const before = createDraft(resumeWithWarnings);
    const removed = removeItem(before, "skills", "skills-8");
    expect(removed.warnings).toHaveLength(2);
    expect(restoreItem(removed, before, "skills", "skills-8").warnings).toHaveLength(3);
  });

  it("settles the warnings of an edited item", () => {
    const draft = createDraft(resumeWithWarnings);
    const saved = saveItem(draft, "experiences", draft.sections.experiences[1]);
    expect(saved.warnings).toHaveLength(2);
  });
});

describe("dates", () => {
  it("accepts what people type and shows it back", () => {
    expect(parseTypedDate("3/2022")).toBe("2022-03");
    expect(parseTypedDate("03-2022")).toBe("2022-03");
    expect(parseTypedDate("2022")).toBe("2022");
    expect(parseTypedDate("13/2022")).toBeNull();
    expect(parseTypedDate("março")).toBeNull();
    expect(formatDate("2022-03")).toBe("03/2022");
    expect(formatPeriod("2022-03", null, "atual")).toBe("03/2022 – atual");
  });

  it("does not compare the month when one of the dates has only the year", () => {
    expect(isBefore("2019", "2019-07")).toBe(false);
    expect(isBefore("2019-06", "2019-07")).toBe(true);
  });
});

describe("item forms", () => {
  const form = {
    role: "Dev",
    company: "Exemplo",
    start_date: "03/2022",
    end_date: "01/2020",
    is_ongoing: false,
    description: "Uma linha\n\n  Outra ",
  };

  it("refuses an end before the start, and an end left out", () => {
    expect(experienceSection.schema.safeParse(form).success).toBe(false);
    expect(experienceSection.schema.safeParse({ ...form, end_date: "" }).success).toBe(false);
  });

  it("turns the current job into the API format", () => {
    expect(experienceSection.schema.parse({ ...form, is_ongoing: true })).toEqual({
      role: "Dev",
      company: "Exemplo",
      start_date: "2022-03",
      end_date: null,
      description: ["Uma linha", "Outra"],
    });
  });

  it("keeps the year optional", () => {
    expect(certificationSection.schema.parse({ name: "X", issuer: "", year: "" })).toEqual({
      name: "X",
      issuer: null,
      year: null,
    });
  });
});

describe("foundSummary", () => {
  it("counts what was found, in singular and plural", () => {
    expect(foundSummary(resumeWithWarnings)).toBe(
      "Encontramos 3 experiências, 1 projeto, 1 formação e 10 competências.",
    );
    expect(foundSummary(almostEmptyResume)).toContain("poucos dados");
  });
});
