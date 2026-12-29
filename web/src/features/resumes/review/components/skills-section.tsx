import { Plus, Sparkles, X } from "lucide-react";
import { type FormEvent, useState } from "react";

import { TextField } from "@/shared/components/text-field";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import type { Skill } from "../../resume-content";
import type { DraftItem, DraftWarning } from "../review-draft";
import { SectionCard } from "./section-card";
import { WarningNotes } from "./warning-notes";

type SkillsSectionProps = {
  skills: DraftItem<Skill>[];
  warnings: DraftWarning[];
  onDismissWarning: (warning: DraftWarning) => void;
  /** Without the two handlers the section is only for reading. */
  onAdd?: (names: string[]) => void;
  onRemove?: (skill: DraftItem<Skill>) => void;
};

const groups = [
  {
    title: "Com exemplo no currículo",
    description: "Aparecem em uma experiência, projeto ou formação.",
    includes: (skill: Skill) => skill.evidence !== "explicitly_listed",
  },
  {
    title: "Só na lista de competências",
    description: "Para contar por completo na análise, cite onde você usou.",
    includes: (skill: Skill) => skill.evidence === "explicitly_listed",
  },
];

const comparable = (name: string) => name.trim().toLocaleLowerCase("pt-BR");

export function SkillsSection({
  skills,
  warnings,
  onDismissWarning,
  onAdd,
  onRemove,
}: SkillsSectionProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const known = new Set(skills.map(({ value }) => comparable(value.name)));
    const added: string[] = [];
    const repeated: string[] = [];
    for (const name of text.split(",").map((part) => part.trim())) {
      if (!name) continue;
      if (known.has(comparable(name))) repeated.push(name);
      else added.push(name);
      known.add(comparable(name));
    }
    if (added.length > 0) onAdd?.(added);
    setText(repeated.join(", "));
    if (repeated.length > 0) setError(`Já está na lista: ${repeated.join(", ")}.`);
    else setError(added.length === 0 ? "Digite uma competência." : null);
  }

  return (
    <SectionCard id="skills" title="Competências" Icon={Sparkles}>
      {skills.length === 0 && (
        <p className="mt-3 leading-6 text-muted-foreground">Nenhuma competência encontrada.</p>
      )}

      {groups.map((group) => {
        const members = skills.filter(({ value }) => group.includes(value));
        if (members.length === 0) return null;
        return (
          <div key={group.title} className="mt-4">
            <h3 className="leading-6 font-semibold">{group.title}</h3>
            <p className="text-sm leading-5 text-muted-foreground">{group.description}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {members.map((skill) => {
                const hasWarning = warnings.some(({ itemId }) => itemId === skill.id);
                return (
                  <li
                    key={skill.id}
                    id={skill.id}
                    tabIndex={-1}
                    className={cn(
                      "flex scroll-mt-24 items-center rounded-full pl-4 font-medium outline-none",
                      !onRemove && "py-2 pr-4",
                      hasWarning ? "bg-warning-bg text-warning" : "bg-brand-50 text-brand-800",
                    )}
                  >
                    <span className="[overflow-wrap:anywhere]">{skill.value.name}</span>
                    {onRemove && (
                      <button
                        type="button"
                        aria-label={`Remover ${skill.value.name}`}
                        onClick={() => onRemove(skill)}
                        className="flex size-11 shrink-0 items-center justify-center rounded-full outline-none hover:bg-foreground/5 focus-visible:ring-3 focus-visible:ring-ring/40"
                      >
                        <X aria-hidden="true" className="size-4" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      <WarningNotes warnings={warnings} onDismiss={onDismissWarning} />

      {onAdd && (
        <form noValidate onSubmit={handleSubmit} className="mt-5 flex items-start gap-2">
          <TextField
            name="new-skill"
            label="Adicionar competência"
            placeholder="Docker, trabalho em equipe"
            hint="Separe por vírgula para adicionar várias."
            error={error}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setError(null);
            }}
            autoComplete="off"
            className="min-w-0 flex-1"
          />
          <Button type="submit" variant="outline" className="mt-6.5 px-4 md:h-12">
            <Plus aria-hidden="true" className="max-sm:hidden" />
            Adicionar
          </Button>
        </form>
      )}
    </SectionCard>
  );
}
