"use client";

import { useMutation } from "@tanstack/react-query";
import { CircleCheck, FileCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { BackLink } from "@/shared/components/back-link";
import { LoadingButton } from "@/shared/components/loading-button";
import { PageTitle } from "@/shared/components/page-title";
import { useUndoToasts } from "@/shared/hooks/use-undo-toasts";
import { countOf } from "@/shared/lib/count-of";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { Button } from "@/shared/ui/button";

import type { ResumeContent } from "../resume-content";
import { EditItemDialog } from "./components/edit-item-dialog";
import { ItemSection } from "./components/item-section";
import { SkillsSection } from "./components/skills-section";
import type { KeptReview } from "./kept-reviews";
import {
  createDraft,
  dismissWarning,
  type DraftItem,
  type DraftWarning,
  removeItem,
  restoreItem,
  saveItem,
  settleSaved,
  type SectionItems,
  type SectionKey,
  toContent,
} from "./review-draft";
import { foundSummary } from "./review-summary";
import {
  certificationSection,
  type EditableSection,
  educationSection,
  experienceSection,
  languageSection,
  personalInformationSection,
  projectSection,
  type SectionDefinition,
  summarySection,
} from "./section-definitions";

type ReviewPageProps = {
  title: string;
  content: ResumeContent;
  isConfirmed: boolean;
  /** Offered once the data is confirmed, which is what the file is made of. */
  atsHref: string;
  /** Resolves with the content as it was saved. */
  save: (content: ResumeContent) => Promise<ResumeContent>;
  /** Where to go once everything is saved. Without it, the person stays here. */
  afterSaveHref: string | null;
  back: { href: string; label: string };
  /** Edits left unsaved in an earlier visit. */
  keptReview?: KeptReview;
  /** Receives every unsaved edit, so leaving the page does not lose it. */
  onUnsavedChange?: (review: KeptReview) => void;
  /** For who gets here from the import, where the button that had the focus is gone. */
  focusTitle?: boolean;
  /** Takes the place of the save bar while there is nothing to save. */
  confirmedBar: ReactNode;
};

function useLeaveWarning(hasChanges: boolean) {
  useEffect(() => {
    if (!hasChanges) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasChanges]);
}

export function ReviewPage({
  title,
  content,
  isConfirmed,
  atsHref,
  save,
  afterSaveHref,
  back,
  keptReview,
  onUnsavedChange,
  focusTitle = false,
  confirmedBar,
}: ReviewPageProps) {
  const router = useRouter();
  const [draft, setDraft] = useState(() => keptReview?.draft ?? createDraft(content));
  const [savedDraft, setSavedDraft] = useState(keptReview?.savedDraft ?? draft);
  const [wasConfirmed, setWasConfirmed] = useState(isConfirmed);
  const [openDialog, setOpenDialog] = useState<ReactNode>(null);
  const addedItems = useRef(keptReview?.addedItems ?? 0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const saving = useMutation({ mutationFn: save });
  const [hasJustSaved, setHasJustSaved] = useState(false);
  const confirmedBarRef = useRef<HTMLDivElement>(null);

  const { sections } = draft;
  // The demo keeps editing and confirming closed, so there is nothing to check either.
  const isReadOnly = IS_DEMO_MODE;
  const warnings = isReadOnly ? [] : draft.warnings;
  const hasChanges = sections !== savedDraft.sections;
  const canSave = !wasConfirmed || hasChanges;
  // Whoever kept editing while it was being saved stays until that is saved too.
  const isLeaving = afterSaveHref !== null && hasJustSaved && !hasChanges && !openDialog;
  const isSaving = saving.isPending || isLeaving;
  const showsConfirmedBar = !canSave && !isSaving;
  useLeaveWarning(hasChanges);
  const offerUndo = useUndoToasts();

  useEffect(() => {
    if (hasChanges) onUnsavedChange?.({ draft, savedDraft, addedItems: addedItems.current });
  }, [hasChanges, draft, savedDraft, onUnsavedChange]);

  useEffect(() => {
    if (!focusTitle) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    titleRef.current?.focus({ preventScroll: true });
  }, [focusTitle]);

  useEffect(() => {
    if (isLeaving) router.replace(afterSaveHref);
  }, [isLeaving, afterSaveHref, router]);

  // The button that had the focus gave its place to the next step.
  useEffect(() => {
    if (hasJustSaved && showsConfirmedBar) {
      confirmedBarRef.current?.querySelector("button")?.focus({ preventScroll: true });
    }
  }, [hasJustSaved, showsConfirmedBar]);

  function nextId(section: SectionKey) {
    addedItems.current += 1;
    return `${section}-added-${addedItems.current}`;
  }

  function dismiss({ id }: DraftWarning) {
    setDraft((current) => dismissWarning(current, id));
  }

  function edit<Key extends EditableSection>(
    definition: SectionDefinition<Key>,
    item: DraftItem<SectionItems[Key]> | null,
  ) {
    const close = () => setOpenDialog(null);
    setOpenDialog(
      <EditItemDialog
        definition={definition}
        value={item?.value ?? null}
        warnings={warnings.filter(({ itemId }) => itemId === item?.id)}
        onClose={close}
        onSave={(value) => {
          const id = item?.id ?? nextId(definition.key);
          setDraft((current) => saveItem(current, definition.key, { id, value }));
          close();
        }}
      />,
    );
  }

  function remove(section: SectionKey, id: string, message: string) {
    const before = draft;
    setDraft((current) => removeItem(current, section, id));
    // The button that had the focus is gone.
    document.getElementById(`${section}-title`)?.focus({ preventScroll: true });
    offerUndo(message, {
      undo: () => setDraft((current) => restoreItem(current, before, section, id)),
    });
  }

  function addSkills(names: string[]) {
    const added = names.map((name) => ({
      id: nextId("skills"),
      value: { name, category: "technical", evidence: "explicitly_listed" } as const,
    }));
    setDraft((current) => added.reduce((next, item) => saveItem(next, "skills", item), current));
  }

  function confirm() {
    saving.mutate(toContent(draft), {
      onSuccess: (saved) => {
        const settled = settleSaved(draft, saved);
        // Anything edited while it was being saved stays, and still has to be saved.
        setDraft((current) => (current.sections === draft.sections ? settled : current));
        setSavedDraft(settled);
        setWasConfirmed(true);
        setHasJustSaved(true);
        toast.success(wasConfirmed ? "Alterações salvas" : "Dados confirmados");
      },
      onError: (error) => toast.error(error.message),
    });
  }

  function sectionProps<Key extends EditableSection>(definition: SectionDefinition<Key>) {
    return {
      definition,
      items: sections[definition.key] as DraftItem<SectionItems[Key]>[],
      warnings,
      onDismissWarning: dismiss,
      onAdd: isReadOnly ? undefined : () => edit(definition, null),
      onEdit: isReadOnly
        ? undefined
        : (item: DraftItem<SectionItems[Key]>) => edit(definition, item),
      onRemove: isReadOnly
        ? undefined
        : (item: DraftItem<SectionItems[Key]>) =>
            remove(definition.key, item.id, definition.adding?.removedText ?? ""),
    };
  }

  function warnedItemName({ section, itemId }: DraftWarning): string | null {
    if (section === "experiences") {
      return sections.experiences.find(({ id }) => id === itemId)?.value.role ?? null;
    }
    if (section === "education") {
      return sections.education.find(({ id }) => id === itemId)?.value.course ?? null;
    }
    return null;
  }

  function statusText() {
    if (hasChanges) return "Há alterações que ainda não foram salvas.";
    return wasConfirmed ? "Dados confirmados." : "Nada é salvo até você confirmar.";
  }

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink {...back} />

      <PageTitle ref={titleRef} tabIndex={-1} className="mt-2">
        {isReadOnly ? "Dados do currículo" : "Confira seus dados"}
      </PageTitle>
      <p className="mt-1 leading-6 [overflow-wrap:anywhere] text-muted-foreground">{title}</p>
      <p className="mt-4 text-lg leading-7 text-pretty">
        {foundSummary(content)}{" "}
        {isReadOnly
          ? "O currículo é fictício e a edição fica fechada na demonstração."
          : "A comparação com a vaga usa o que você confirmar aqui."}
      </p>
      {wasConfirmed && (
        <Button asChild variant="outline" className="mt-4 w-full sm:w-auto">
          <Link href={atsHref}>
            <FileCheck aria-hidden="true" />
            Baixar em formato ATS
          </Link>
        </Button>
      )}

      {warnings.length > 0 && (
        <section
          aria-labelledby="warnings-title"
          className="mt-6 rounded-2xl bg-warning-bg p-4 text-warning sm:p-5"
        >
          <h2
            id="warnings-title"
            className="flex items-center gap-2 text-lg leading-6 font-bold text-warning"
          >
            <TriangleAlert aria-hidden="true" className="size-5" strokeWidth={1.75} />
            {countOf(warnings.length, "ponto para conferir", "pontos para conferir")}
          </h2>
          <ul className="mt-2">
            {warnings.map((warning) => (
              <li key={warning.id}>
                <a
                  href={`#${warning.itemId}`}
                  className="flex min-h-11 items-center rounded-lg py-1 leading-5 font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  {[warnedItemName(warning), warning.message].filter(Boolean).join(": ")}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6 grid gap-4">
        <ItemSection {...sectionProps(personalInformationSection)} />
        <ItemSection {...sectionProps(summarySection)} />
        <ItemSection {...sectionProps(experienceSection)} />
        <ItemSection {...sectionProps(projectSection)} />
        <ItemSection {...sectionProps(educationSection)} />
        <SkillsSection
          skills={sections.skills}
          warnings={warnings.filter(({ section }) => section === "skills")}
          onDismissWarning={dismiss}
          onAdd={isReadOnly ? undefined : addSkills}
          onRemove={
            isReadOnly
              ? undefined
              : ({ id, value }) => remove("skills", id, `${value.name}: competência removida`)
          }
        />
        <ItemSection {...sectionProps(languageSection)} />
        <ItemSection {...sectionProps(certificationSection)} />
      </div>

      {isReadOnly ? null : showsConfirmedBar ? (
        <div ref={confirmedBarRef} className="contents">
          {confirmedBar}
        </div>
      ) : (
        <div className="sticky bottom-0 z-30 -mx-5 mt-6 border-t border-border bg-background/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:mx-0 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-0">
          <p
            aria-live="polite"
            className="flex items-center gap-2 text-sm leading-5 text-muted-foreground max-sm:mb-2 max-sm:justify-center"
          >
            {wasConfirmed && !hasChanges && (
              <CircleCheck aria-hidden="true" className="size-5 text-success" strokeWidth={1.75} />
            )}
            {statusText()}
          </p>
          <LoadingButton
            size="lg"
            isPending={isSaving}
            isUnavailable={!canSave}
            onClick={confirm}
            className="w-full sm:w-auto"
          >
            {isSaving ? "Salvando..." : wasConfirmed ? "Salvar alterações" : "Confirmar dados"}
          </LoadingButton>
        </div>
      )}

      {openDialog}
    </div>
  );
}
