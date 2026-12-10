"use client";

import { useReducedMotion } from "motion/react";
import { Fragment, useEffect, useState, type ReactNode } from "react";

const MIN_INTERVAL_MS = 3000;
const MAX_INTERVAL_MS = 5000;

type DemoLoopProps = {
  children: ReactNode;
  intervalMs?: number;
};

export function DemoLoop({ children, intervalMs = 4500 }: DemoLoopProps) {
  const prefersReducedMotion = useReducedMotion();
  const [cycle, setCycle] = useState(0);
  const interval = Math.min(Math.max(intervalMs, MIN_INTERVAL_MS), MAX_INTERVAL_MS);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const timer = setInterval(() => setCycle((current) => current + 1), interval);
    return () => clearInterval(timer);
  }, [prefersReducedMotion, interval]);

  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden rounded-2xl border border-border bg-surface p-4"
    >
      <Fragment key={cycle}>{children}</Fragment>
    </div>
  );
}
