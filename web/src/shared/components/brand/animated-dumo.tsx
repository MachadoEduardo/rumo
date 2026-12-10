"use client";

import { motion, useReducedMotion, type TargetAndTransition, type Transition } from "motion/react";

import { cn } from "@/shared/lib/utils";

import { Dumo, type DumoProps, type DumoState } from "./dumo";

type StateMotion = {
  initial?: TargetAndTransition;
  animate: TargetAndTransition;
  transition: Transition;
};

const motionByState: Record<DumoState, StateMotion> = {
  idle: {
    animate: { y: [0, -6, 0], rotate: [0, -2, 0] },
    transition: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
  },
  processing: {
    animate: { x: [0, 5, 0], y: [0, -4, 0] },
    transition: { duration: 1.6, repeat: Infinity, ease: "easeInOut" },
  },
  success: {
    animate: { rotate: [0, -360], y: [0, -14, 0] },
    transition: { duration: 0.9, ease: "easeInOut" },
  },
  uncertain: {
    animate: { rotate: [0, -5, 4, 0] },
    transition: { duration: 1.2, ease: "easeInOut" },
  },
  error: {
    initial: { y: -24, rotate: -15, opacity: 0 },
    animate: { y: 0, rotate: 0, opacity: 1 },
    transition: { type: "spring", stiffness: 300, damping: 14 },
  },
};

export function AnimatedDumo({ state = "idle", label, className }: DumoProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <Dumo state={state} label={label} className={className} />;
  }

  const { initial, animate, transition } = motionByState[state];

  return (
    <motion.div
      key={state}
      initial={initial}
      animate={animate}
      transition={transition}
      className={cn("w-40 min-w-16", className)}
    >
      <Dumo state={state} label={label} className="w-full" />
    </motion.div>
  );
}
