"use client";

import { motion } from "motion/react";

import { IllustrationFrame, popIn } from "./illustration-frame";

const textLineWidths = ["w-full", "w-11/12", "w-3/5"];

const extractedRequirements = [
  { label: "SQL · obrigatório", className: "bg-accent text-accent-foreground" },
  { label: "AWS · diferencial", className: "bg-muted text-muted-foreground" },
];

export function JobDescriptionIllustration() {
  return (
    <IllustrationFrame className="flex flex-col justify-center gap-3">
      <div className="rounded-lg border border-border bg-card p-3">
        <p className="text-xs text-muted-foreground">Descrição da vaga</p>
        <div className="mt-2 flex flex-col gap-1.5">
          {textLineWidths.map((width, index) => (
            <motion.div
              key={width}
              variants={{
                hidden: { scaleX: 0 },
                visible: {
                  scaleX: 1,
                  transition: { delay: index * 0.3, duration: 0.35, ease: "easeOut" },
                },
              }}
              className={`h-2 origin-left rounded-full bg-border ${width}`}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {extractedRequirements.map((requirement, index) => (
          <motion.span
            key={requirement.label}
            variants={popIn}
            custom={1.1 + index * 0.15}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${requirement.className}`}
          >
            {requirement.label}
          </motion.span>
        ))}
      </div>
    </IllustrationFrame>
  );
}
