"use client";

import { motion } from "motion/react";

import { cn } from "@/shared/lib/utils";

import { requirementStatusStyles } from "@/shared/components/diagnosis/requirement-badge";
import type { NumberedAnnotation } from "./demo-data";

type AnnotationCardProps = {
  annotation: NumberedAnnotation;
  tilt: string;
  delay: number;
};

export function AnnotationCard({ annotation, tilt, delay }: AnnotationCardProps) {
  const style = requirementStatusStyles[annotation.status];
  const Icon = style.icon;

  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.25, ease: "easeOut" }}
      className={cn("rounded-xl p-4 shadow-sm", style.background, tilt)}
    >
      <p className={cn("flex items-center gap-1.5 text-xs font-semibold", style.text)}>
        {annotation.marker && (
          <span
            className={cn(
              "inline-flex size-5 items-center justify-center rounded-full text-[11px] text-white",
              style.solid,
            )}
          >
            {annotation.marker}
          </span>
        )}
        <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
        {style.label}
      </p>
      <p className="mt-1 font-semibold">{annotation.requirement}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">{annotation.note}</p>
    </motion.li>
  );
}
