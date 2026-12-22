"use client";

import { Loader2, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { BackLink } from "@/shared/components/back-link";
import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import { useUndoToasts } from "@/shared/hooks/use-undo-toasts";
import { formatDay } from "@/shared/lib/format-day";
import { Button } from "@/shared/ui/button";

import type { GapAnswer, MatchItem, MatchResult, RequirementCorrection } from "../match-result";
import { GapCard } from "./components/gap-card";
import { NextStep } from "./components/next-step";
import { RemovedRequirements } from "./components/removed-requirements";
import { requirementMenuId } from "./components/requirement-menu";
import { ResultNotice } from "./components/result-notice";
import { RequirementRows } from "./components/requirement-rows";
import { ScoreBar } from "./components/score-bar";
import { ScoreCard } from "./components/score-card";
import { groupItems, scoreChangeText } from "./result-text";

const HIGHLIGHT_MS = 1600;

type ResultPageProps = {
  result: MatchResult;
  /** Both resolve with the result as it was saved, with the new score. */
  onAnswer: (item: MatchItem, answer: GapAnswer | null) => Promise<MatchResult>;
  onCorrect: (item: MatchItem, correction: RequirementCorrection) => Promise<MatchResult>;
  onAnalyzeAgain: () => void;
  isAnalyzingAgain: boolean;
  /** For who gets here from the progress, where the button that had the focus is gone. */
  focusTitle: boolean;
};

function correctionText(item: MatchItem, correction: RequirementCorrection): string {
  if ("type" in correction) {
    const type = correction.type === "required" ? "obrigatório" : "diferencial";
    return `“${item.text}” agora é ${type}.`;
  }
  return correction.is_removed
    ? `“${item.text}” saiu da análise.`
    : `“${item.text}” voltou para a análise.`;
}

export function ResultPage({
  result,
  onAnswer,
  onCorrect,
  onAnalyzeAgain,
  isAnalyzingAgain,
  focusTitle,
}: ResultPageProps) {
  const [savingId, setSavingId] = useState<string | null>(null);
  const [movedItem, setMovedItem] = useState<{ id: string } | null>(null);
  const scoreCardRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const offerUndo = useUndoToasts();

  const { job, items } = result;
  const resumeHref = `/curriculos/${result.resume_id}`;
  const { gaps, met, notAssessable, removed } = groupItems(items);
  const hasAssessable = gaps.length + met.length > 0;

  useEffect(() => {
    if (!focusTitle) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    titleRef.current?.focus({ preventScroll: true });
  }, [focusTitle]);

  // The card changes place, so the page follows it.
  useEffect(() => {
    if (!movedItem) return;
    const menu = document.getElementById(requirementMenuId(movedItem.id));
    menu?.focus({ preventScroll: true });
    menu?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const timer = setTimeout(() => setMovedItem(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [movedItem]);

  async function answer(item: MatchItem, value: GapAnswer | null) {
    try {
      await onAnswer(item, value);
      return true;
    } catch (error) {
      toast.error((error as Error).message);
      return false;
    }
  }

  async function correct(item: MatchItem, correction: RequirementCorrection, isUndo = false) {
    if (savingId) return;
    setSavingId(item.id);
    try {
      const updated = await onCorrect(item, correction);
      const isRemoval = "is_removed" in correction && correction.is_removed;
      if (isRemoval) contentRef.current?.focus({ preventScroll: true });
      else setMovedItem({ id: item.id });

      const undo: RequirementCorrection =
        "type" in correction ? { type: item.type } : { is_removed: !correction.is_removed };
      offerUndo(correctionText(item, correction), {
        description: scoreChangeText(result, updated),
        undo: isUndo ? undefined : () => undoRef.current(item, undo),
      });
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSavingId(null);
    }
  }

  // The toast outlives the render that created it and needs the current score.
  const undoRef = useRef((item: MatchItem, undo: RequirementCorrection) => {
    void correct(item, undo, true);
  });
  useEffect(() => {
    undoRef.current = (item, undo) => void correct(item, undo, true);
  });

  const rowProps = {
    savingId,
    highlightedId: movedItem?.id ?? null,
    onCorrect: (item: MatchItem, correction: RequirementCorrection) =>
      void correct(item, correction),
  };

  return (
    <div className="mx-auto max-w-5xl">
      <ScoreBar result={result} cardRef={scoreCardRef} />

      <BackLink href="/vagas" label="Vagas" />

      <h1
        ref={titleRef}
        tabIndex={-1}
        className="mt-2 text-3xl leading-10 font-extrabold [overflow-wrap:anywhere] outline-none"
      >
        {job.title ?? "Vaga sem cargo informado"}
      </h1>
      {job.company && <p className="mt-1 text-lg leading-7">{job.company}</p>}
      <p className="mt-1 text-sm leading-5 [overflow-wrap:anywhere] text-muted-foreground">
        Currículo {result.resume_title}, analisado em {formatDay(result.created_at)}
      </p>
      <Link
        href={`/ats/${result.resume_id}`}
        className="inline-flex min-h-11 items-center rounded-md text-sm font-medium text-brand-700 underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        Baixar currículo em formato ATS
      </Link>

      {result.newer_match_id ? (
        <ResultNotice
          title="Há uma análise mais nova"
          description="Esta é uma análise anterior do mesmo currículo com a mesma vaga."
        >
          <Button asChild className="w-full sm:w-auto">
            <Link href={`/analises/${result.newer_match_id}`}>Ver a mais recente</Link>
          </Button>
        </ResultNotice>
      ) : (
        result.has_resume_changed && (
          <ResultNotice
            title="O currículo mudou depois desta análise"
            description="A nota ainda é da versão anterior. Suas correções na vaga continuam na nova análise, e as respostas também, menos “Está no currículo”."
          >
            <Button
              onClick={isAnalyzingAgain ? undefined : onAnalyzeAgain}
              aria-disabled={isAnalyzingAgain}
              className="w-full aria-disabled:opacity-80 sm:w-auto"
            >
              {isAnalyzingAgain ? (
                <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
              ) : (
                <RefreshCw aria-hidden="true" />
              )}
              Analisar de novo
            </Button>
          </ResultNotice>
        )
      )}

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-8">
          <ScoreCard result={result} ref={scoreCardRef} />
        </div>

        <div
          ref={contentRef}
          tabIndex={-1}
          role="group"
          aria-label="Requisitos da vaga"
          className="min-w-0 space-y-10 outline-none"
        >
          {gaps.length > 0 && (
            <>
              <section aria-labelledby="gaps-title">
                <h2 id="gaps-title" className="text-2xl leading-8 font-bold">
                  O que falta no currículo
                </h2>
                <p className="mt-1 leading-6 text-pretty text-muted-foreground">
                  Diga qual é o seu caso em cada um. A resposta não muda a nota. Se a vaga não pede
                  isso, corrija pelo menu do cartão.
                </p>
                <ul className="mt-4 grid gap-4">
                  {gaps.map((item) => (
                    <GapCard
                      key={item.id}
                      item={item}
                      resumeHref={resumeHref}
                      isSaving={item.id === savingId}
                      isHighlighted={item.id === movedItem?.id}
                      onAnswer={(value) => answer(item, value)}
                      onCorrect={(correction) => void correct(item, correction)}
                    />
                  ))}
                </ul>
              </section>
              <NextStep
                gaps={gaps}
                hasResumeChanged={result.has_resume_changed}
                resumeHref={resumeHref}
              />
            </>
          )}

          {gaps.length === 0 && hasAssessable && (
            <section
              aria-labelledby="all-met-title"
              className="flex flex-col gap-4 rounded-2xl bg-brand-50 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-6"
            >
              <AnimatedDumo state="success" className="w-28 shrink-0" />
              <div>
                <h2 id="all-met-title" className="text-xl leading-7 font-bold">
                  Seu currículo atende a todos os requisitos avaliados
                </h2>
                <p className="mt-1 leading-6 text-pretty">
                  {notAssessable.length > 0
                    ? "Antes de se candidatar, confira os itens que o currículo não permite avaliar."
                    : "Não há nada para incluir no currículo para esta vaga."}
                </p>
                <Button asChild variant="outline" className="mt-4 w-full sm:w-auto">
                  <Link href="/analises/nova">Analisar outra vaga</Link>
                </Button>
              </div>
            </section>
          )}

          {met.length > 0 && (
            <section aria-labelledby="met-title">
              <h2 id="met-title" className="mb-4 text-2xl leading-8 font-bold">
                O que o currículo atende
              </h2>
              <RequirementRows items={met} {...rowProps} />
            </section>
          )}

          {notAssessable.length > 0 && (
            <section aria-labelledby="not-assessable-title">
              <h2 id="not-assessable-title" className="text-2xl leading-8 font-bold">
                Não dá para avaliar pelo currículo
              </h2>
              <p className="mt-1 mb-4 leading-6 text-pretty text-muted-foreground">
                Estes itens ficam fora da nota. Confira se eles servem para você.
              </p>
              <RequirementRows items={notAssessable} {...rowProps} />
            </section>
          )}

          {removed.length > 0 && (
            <RemovedRequirements
              items={removed}
              savingId={savingId}
              onRestore={(item) => void correct(item, { is_removed: false })}
            />
          )}
        </div>
      </div>
    </div>
  );
}
