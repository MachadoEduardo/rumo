import type {
  Certification,
  Education,
  Experience,
  Language,
  PersonalInformation,
  Project,
  ResumeContent,
  Skill,
} from "../resume-content";

/** Personal information and summary are lists of one, so every section works the same way. */
export type SectionItems = {
  personal_information: PersonalInformation;
  summary: { text: string | null };
  experiences: Experience;
  projects: Project;
  education: Education;
  skills: Skill;
  languages: Language;
  certifications: Certification;
};

export type SectionKey = keyof SectionItems;

export type DraftItem<Value> = { id: string; value: Value };

export type DraftWarning = { id: string; section: SectionKey; itemId: string; message: string };

export type ReviewDraft = {
  sections: { [Key in SectionKey]: DraftItem<SectionItems[Key]>[] };
  warnings: DraftWarning[];
};

const sectionKeys: SectionKey[] = [
  "personal_information",
  "summary",
  "experiences",
  "projects",
  "education",
  "skills",
  "languages",
  "certifications",
];

function withIds<Value>(section: SectionKey, values: Value[]): DraftItem<Value>[] {
  return values.map((value, index) => ({ id: `${section}-${index}`, value }));
}

/** Warnings come as paths with positions ("experiences.0.end_date"). They are tied to the
 * item here, because positions change as soon as something is removed. */
export function createDraft(content: ResumeContent): ReviewDraft {
  const sections: ReviewDraft["sections"] = {
    personal_information: withIds("personal_information", [content.personal_information]),
    summary: withIds("summary", [{ text: content.summary }]),
    experiences: withIds("experiences", content.experiences),
    projects: withIds("projects", content.projects),
    education: withIds("education", content.education),
    skills: withIds("skills", content.skills),
    languages: withIds("languages", content.languages),
    certifications: withIds("certifications", content.certifications),
  };
  const warnings = content.extraction_warnings.flatMap(({ field, message }, index) => {
    const [sectionName, position] = field.split(".");
    const section = sectionKeys.find((key) => key === sectionName);
    if (!section) return [];
    const item = sections[section][Number(position)] ?? sections[section][0];
    const itemId = item?.id ?? section;
    return [{ id: `warning-${index}`, section, itemId, message }];
  });
  return { sections, warnings };
}

export function toContent({ sections }: ReviewDraft): ResumeContent {
  const valuesOf = <Value>(items: DraftItem<Value>[]) => items.map((item) => item.value);
  return {
    personal_information: sections.personal_information[0].value,
    summary: sections.summary[0].value.text,
    experiences: valuesOf(sections.experiences),
    projects: valuesOf(sections.projects),
    education: valuesOf(sections.education),
    skills: valuesOf(sections.skills),
    languages: valuesOf(sections.languages),
    certifications: valuesOf(sections.certifications),
    extraction_warnings: [],
  };
}

function withSection<Key extends SectionKey>(
  draft: ReviewDraft,
  section: Key,
  items: DraftItem<SectionItems[Key]>[],
): ReviewDraft {
  return { ...draft, sections: { ...draft.sections, [section]: items } };
}

/** Replaces the item, or adds it at the end when the id is new. Editing settles its warnings. */
export function saveItem<Key extends SectionKey>(
  draft: ReviewDraft,
  section: Key,
  item: DraftItem<SectionItems[Key]>,
): ReviewDraft {
  const items: DraftItem<SectionItems[Key]>[] = draft.sections[section];
  const exists = items.some(({ id }) => id === item.id);
  const saved = exists
    ? items.map((current) => (current.id === item.id ? item : current))
    : [...items, item];
  return withSection(
    { ...draft, warnings: draft.warnings.filter(({ itemId }) => itemId !== item.id) },
    section,
    saved,
  );
}

/** Removing either copy of a repeated skill settles the warning about the repetition. */
function itemsSettledByRemoval(draft: ReviewDraft, section: SectionKey, id: string): string[] {
  if (section !== "skills") return [id];
  const nameOf = (item?: DraftItem<Skill>) => item?.value.name.toLocaleLowerCase("pt-BR");
  const removed = nameOf(draft.sections.skills.find((skill) => skill.id === id));
  return draft.sections.skills.filter((skill) => nameOf(skill) === removed).map(({ id }) => id);
}

export function removeItem<Key extends SectionKey>(
  draft: ReviewDraft,
  section: Key,
  id: string,
): ReviewDraft {
  const items: DraftItem<SectionItems[Key]>[] = draft.sections[section];
  const settled = itemsSettledByRemoval(draft, section, id);
  return withSection(
    { ...draft, warnings: draft.warnings.filter(({ itemId }) => !settled.includes(itemId)) },
    section,
    items.filter((item) => item.id !== id),
  );
}

/** Undoes one removal and keeps whatever else changed after it. */
export function restoreItem<Key extends SectionKey>(
  draft: ReviewDraft,
  before: ReviewDraft,
  section: Key,
  id: string,
): ReviewDraft {
  const previousItems: DraftItem<SectionItems[Key]>[] = before.sections[section];
  const position = previousItems.findIndex((item) => item.id === id);
  const items: DraftItem<SectionItems[Key]>[] = draft.sections[section];
  if (position < 0 || items.some((item) => item.id === id)) return draft;
  const settled = itemsSettledByRemoval(before, section, id);
  return withSection(
    {
      ...draft,
      warnings: [
        ...draft.warnings,
        ...before.warnings.filter(({ itemId }) => settled.includes(itemId)),
      ],
    },
    section,
    [...items.slice(0, position), previousItems[position], ...items.slice(position)],
  );
}

export function dismissWarning(draft: ReviewDraft, warningId: string): ReviewDraft {
  return { ...draft, warnings: draft.warnings.filter(({ id }) => id !== warningId) };
}

/** After saving, only the skills' evidence comes back different. Ids stay, so a removal made
 * just before can still be undone. */
export function settleSaved(draft: ReviewDraft, saved: ResumeContent): ReviewDraft {
  const skills = draft.sections.skills.map((item, index) => ({
    id: item.id,
    value: saved.skills[index] ?? item.value,
  }));
  return { sections: { ...draft.sections, skills }, warnings: [] };
}
