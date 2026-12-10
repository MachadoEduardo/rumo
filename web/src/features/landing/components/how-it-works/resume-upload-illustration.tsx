"use client";

import { FileText } from "lucide-react";
import { motion } from "motion/react";

import { IllustrationFrame, popIn } from "./illustration-frame";

const foundSkills = ["SQL", "Power BI", "Python", "ETL"];

export function ResumeUploadIllustration() {
  return (
    <IllustrationFrame className="flex flex-col items-center justify-center gap-4 border-2 border-dashed border-brand-200 bg-brand-50/60">
      <motion.div
        variants={{
          hidden: { opacity: 0, y: -28 },
          visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
        }}
        className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 shadow-sm"
      >
        <FileText className="size-5 text-primary" strokeWidth={1.75} />
        <span className="text-sm font-medium">curriculo.pdf</span>
      </motion.div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {foundSkills.map((skill, index) => (
          <motion.span
            key={skill}
            variants={popIn}
            custom={0.6 + index * 0.12}
            className="rounded-full bg-success-bg px-2.5 py-1 text-xs font-semibold text-success"
          >
            {skill}
          </motion.span>
        ))}
      </div>
    </IllustrationFrame>
  );
}
