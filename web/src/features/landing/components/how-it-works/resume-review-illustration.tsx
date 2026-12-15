"use client";

import { Check, Pencil } from "lucide-react";
import { motion } from "motion/react";

import { IllustrationFrame, popIn } from "./illustration-frame";

const confirmedItems = ["Analista de Dados · 2022 até hoje", "SQL, Power BI e Python"];

export function ResumeReviewIllustration() {
  return (
    <IllustrationFrame className="flex flex-col justify-center gap-2">
      {confirmedItems.map((item, index) => (
        <motion.div
          key={item}
          variants={popIn}
          custom={index * 0.2}
          className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium"
        >
          <span className="truncate">{item}</span>
          <Check className="size-4 shrink-0 text-success" strokeWidth={2.5} />
        </motion.div>
      ))}
      <motion.div
        variants={popIn}
        custom={0.6}
        className="flex items-center justify-between gap-3 rounded-lg border border-brand-500 bg-brand-50 px-3 py-2 text-sm font-medium"
      >
        <span className="truncate">
          <s className="text-muted-foreground">Excel básico</s> Excel avançado
        </span>
        <Pencil className="size-4 shrink-0 text-brand-700" strokeWidth={2} />
      </motion.div>
    </IllustrationFrame>
  );
}
