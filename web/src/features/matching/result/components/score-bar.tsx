"use client";

import { type RefObject, useEffect, useState } from "react";

import { cn } from "@/shared/lib/utils";

import type { MatchResult } from "../../match-result";
import { bandNames, missingRequiredText } from "../result-text";

const HEADER_HEIGHT = 64;

function useIsAbove(ref: RefObject<HTMLElement | null>): boolean {
  const [isAbove, setIsAbove] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        setIsAbove(!entry.isIntersecting && entry.boundingClientRect.bottom <= HEADER_HEIGHT),
      { rootMargin: `-${HEADER_HEIGHT}px 0px 0px 0px` },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);

  return isAbove;
}

type ScoreBarProps = { result: MatchResult; cardRef: RefObject<HTMLElement | null> };

/** Small screens: keeps the score in sight while the person corrects the requirements below. */
export function ScoreBar({ result, cardRef }: ScoreBarProps) {
  const isVisible = useIsAbove(cardRef);
  const { score, band, items } = result;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-x-0 top-16 z-30 border-b border-border bg-background/95 px-5 backdrop-blur-sm transition-[opacity,transform] duration-200 lg:hidden",
        !isVisible && "-translate-y-full opacity-0",
      )}
    >
      <p className="mx-auto flex h-12 max-w-5xl items-center gap-3 text-sm whitespace-nowrap">
        {score === null || band === null ? (
          <span className="font-semibold">Sem nota</span>
        ) : (
          <>
            <span className="font-heading text-2xl font-extrabold tabular-nums">{score}</span>
            <span className="font-semibold">{bandNames[band]}</span>
            <span className="ml-auto truncate font-medium text-danger">
              {missingRequiredText(items)?.replace(/ requisitos?/, "")}
            </span>
          </>
        )}
      </p>
    </div>
  );
}
