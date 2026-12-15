"use client";

import { motion } from "motion/react";

import {
  RequirementBadge,
  type RequirementStatus,
} from "@/shared/components/diagnosis/requirement-badge";
import { IllustrationFrame, popIn } from "./illustration-frame";

const EXAMPLE_SCORE = 78;

const classifiedRequirements: { name: string; status: RequirementStatus }[] = [
  { name: "SQL", status: "met" },
  { name: "Python", status: "partial" },
  { name: "AWS", status: "missing" },
];

export function DiagnosisIllustration() {
  return (
    <IllustrationFrame className="flex items-center gap-3 sm:gap-4">
      <div className="relative size-20 shrink-0">
        <svg viewBox="0 0 80 80" fill="none" className="size-full -rotate-90">
          <circle cx="40" cy="40" r="32" strokeWidth={7} className="stroke-success-bg" />
          <motion.circle
            cx="40"
            cy="40"
            r="32"
            strokeWidth={7}
            strokeLinecap="round"
            className="stroke-success"
            variants={{
              hidden: { pathLength: 0, opacity: 0 },
              visible: {
                pathLength: EXAMPLE_SCORE / 100,
                opacity: 1,
                transition: { duration: 1, ease: "easeOut" },
              },
            }}
          />
        </svg>
        <motion.span
          variants={popIn}
          custom={0.5}
          className="absolute inset-0 flex items-center justify-center font-heading text-2xl font-extrabold"
        >
          {EXAMPLE_SCORE}
        </motion.span>
      </div>

      <ul className="flex min-w-0 flex-1 flex-col gap-2">
        {classifiedRequirements.map((requirement, index) => (
          <motion.li
            key={requirement.name}
            variants={popIn}
            custom={0.3 + index * 0.2}
            className="flex items-center justify-between gap-1 text-sm font-medium"
          >
            {requirement.name}
            <RequirementBadge status={requirement.status} />
          </motion.li>
        ))}
      </ul>
    </IllustrationFrame>
  );
}
