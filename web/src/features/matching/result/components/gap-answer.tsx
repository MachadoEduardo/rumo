"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import type { GapAnswer as Answer, MatchItem } from "../../match-result";
import { gapAnswers } from "../result-text";

type GapAnswerProps = {
  item: MatchItem;
  resumeHref: string;
  /** Resolves with false when the answer was not saved and the previous one is back. */
  onAnswer: (answer: Answer | null) => Promise<boolean>;
};

export function GapAnswer({ item, resumeHref, onAnswer }: GapAnswerProps) {
  const [isChoosing, setIsChoosing] = useState(false);
  const [failures, setFailures] = useState(0);
  const groupRef = useRef<HTMLDivElement>(null);
  const shouldFocus = useRef(false);
  const current = gapAnswers.find(({ value }) => value === item.gap_answer);
  const showsOptions = !current || isChoosing;

  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    groupRef.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [showsOptions]);

  useEffect(() => {
    if (failures === 0 || document.activeElement !== document.body) return;
    groupRef.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [failures]);

  function show(choosing: boolean) {
    // The button that had the focus is about to disappear.
    shouldFocus.current = true;
    setIsChoosing(choosing);
  }

  async function choose(answer: Answer | null) {
    show(false);
    if (answer === item.gap_answer) return;
    if (!(await onAnswer(answer))) setFailures((count) => count + 1);
  }

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label={`Sua resposta sobre ${item.text}`}
      className="mt-4 border-t border-border pt-4"
    >
      {showsOptions ? (
        <>
          <p className="text-sm leading-5 font-semibold">Qual é o seu caso?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {gapAnswers.map(({ value, label }) => (
              <Button
                key={value}
                variant="outline"
                aria-pressed={value === item.gap_answer}
                onClick={() => choose(value)}
                className={cn(
                  "border-input px-4 font-medium",
                  value === item.gap_answer && "border-primary bg-brand-50 text-brand-700",
                )}
              >
                {value === item.gap_answer && <Check aria-hidden="true" />}
                {label}
              </Button>
            ))}
            {current && (
              <Button variant="ghost" onClick={() => choose(null)} className="px-4 font-medium">
                Apagar resposta
              </Button>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div className="flex min-w-0 flex-1 basis-56 items-start gap-2">
            <Check
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-primary"
              strokeWidth={2}
            />
            <div>
              <p className="leading-6 font-semibold">{current.label}</p>
              <p className="text-sm leading-5 text-pretty text-muted-foreground">
                {current.effect}
              </p>
              {current.value === "is_in_resume" && !IS_DEMO_MODE && (
                <Link
                  href={resumeHref}
                  className="inline-flex min-h-11 items-center rounded-md font-medium text-brand-700 underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  Editar currículo
                </Link>
              )}
            </div>
          </div>
          <Button variant="ghost" onClick={() => show(true)} className="-mx-1 px-4 text-brand-700">
            Trocar resposta
          </Button>
        </div>
      )}
    </div>
  );
}
