import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { Fragment } from "react";

import { Button } from "@/shared/ui/button";

import type { DraftItem, DraftWarning, SectionItems } from "../review-draft";
import type { EditableSection, ItemText, SectionDefinition } from "../section-definitions";
import { SectionCard } from "./section-card";
import { WarningNotes } from "./warning-notes";

function ItemDetails({ text }: { text: ItemText }) {
  // Each part stays on one line, so a phone number is not split between two.
  const parts = text.subtitle?.split(" · ") ?? [];
  return (
    <>
      {text.title && (
        <h3 className="leading-6 font-semibold [overflow-wrap:anywhere]">{text.title}</h3>
      )}
      {text.subtitle && (
        <p className="leading-6 [overflow-wrap:anywhere] text-muted-foreground">
          {parts.map((part, index) => (
            <Fragment key={part}>
              {index > 0 && " "}
              <span className="inline-block max-w-full">
                {part}
                {index < parts.length - 1 && " ·"}
              </span>
            </Fragment>
          ))}
        </p>
      )}
      {text.period && <p className="text-sm leading-6 text-muted-foreground">{text.period}</p>}
      {text.lines && text.lines.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 leading-6 marker:text-brand-500">
          {text.lines.map((line, index) => (
            <li key={index} className="[overflow-wrap:anywhere]">
              {line}
            </li>
          ))}
        </ul>
      )}
      {text.tags && text.tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {text.tags.map((tag, index) => (
            <li
              key={index}
              className="rounded-full bg-brand-50 px-3 py-1 text-sm leading-5 font-medium text-brand-800"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}
      {text.links?.map((link) => (
        <a
          key={link}
          href={link}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-11 w-fit max-w-full items-center gap-2 rounded-lg text-brand-700 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <ExternalLink aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            {link.replace(/^https?:\/\//, "")}
          </span>
          <span className="sr-only">(abre em nova aba)</span>
        </a>
      ))}
    </>
  );
}

type ItemSectionProps<Key extends EditableSection> = {
  definition: SectionDefinition<Key>;
  items: DraftItem<SectionItems[Key]>[];
  warnings: DraftWarning[];
  onDismissWarning: (warning: DraftWarning) => void;
  /** Without the three handlers the section is only for reading. */
  onEdit?: (item: DraftItem<SectionItems[Key]>) => void;
  onAdd?: () => void;
  onRemove?: (item: DraftItem<SectionItems[Key]>) => void;
};

export function ItemSection<Key extends EditableSection>({
  definition,
  items,
  warnings,
  onDismissWarning,
  onEdit,
  onAdd,
  onRemove,
}: ItemSectionProps<Key>) {
  const { key, title, Icon, adding } = definition;

  return (
    <SectionCard
      id={key}
      title={title}
      Icon={Icon}
      add={adding && onAdd && { label: adding.label, onClick: onAdd }}
    >
      {items.length === 0 && (
        <p className="mt-3 leading-6 text-muted-foreground">{adding?.emptyText}</p>
      )}
      <ul className="divide-y divide-border">
        {items.map((item) => {
          const text = definition.describe(item.value);
          const name = text.title || title;
          return (
            <li key={item.id} id={item.id} tabIndex={-1} className="scroll-mt-24 py-4 outline-none">
              <ItemDetails text={text} />
              <WarningNotes
                warnings={warnings.filter(({ itemId }) => itemId === item.id)}
                onDismiss={onDismissWarning}
              />
              <div className="mt-2 -ml-4 flex empty:hidden">
                {onEdit && (
                  <Button
                    variant="ghost"
                    className="px-4 text-brand-700"
                    aria-label={`Editar ${name}`}
                    onClick={() => onEdit(item)}
                  >
                    <Pencil aria-hidden="true" className="size-4" />
                    Editar
                  </Button>
                )}
                {adding && onRemove && (
                  <Button
                    variant="ghost"
                    className="px-4 text-muted-foreground"
                    aria-label={`Remover ${name}`}
                    onClick={() => onRemove(item)}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    Remover
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}
