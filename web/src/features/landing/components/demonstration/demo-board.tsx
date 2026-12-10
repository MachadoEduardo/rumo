"use client";

import { motion } from "motion/react";

import { ScoreRing } from "@/shared/components/diagnosis/score-ring";
import { AnnotationCard } from "./annotation-card";
import { numberAnnotations, type DemoJob } from "./demo-data";
import { ResumeMockup } from "./resume-mockup";

const tilts = ["lg:-rotate-2", "lg:rotate-1", "lg:rotate-2", "lg:-rotate-1"];

export function DemoBoard({ job }: { job: DemoJob }) {
  const annotations = numberAnnotations(job.annotations);
  const leftAnnotations = annotations.slice(0, 2);
  const rightAnnotations = annotations.slice(2);

  return (
    <div className="grid gap-6 lg:min-h-[30rem] lg:grid-cols-[1fr_minmax(0,28rem)_1fr] lg:items-start lg:gap-10">
      <div className="order-1 lg:order-2">
        <ResumeMockup annotations={annotations} />
      </div>

      <ul className="order-3 grid gap-4 sm:grid-cols-2 lg:order-1 lg:grid-cols-1 lg:gap-8 lg:pt-12">
        {leftAnnotations.map((annotation, index) => (
          <AnnotationCard
            key={annotation.requirement}
            annotation={annotation}
            tilt={tilts[index]}
            delay={index * 0.08}
          />
        ))}
      </ul>

      <div className="contents lg:order-3 lg:flex lg:flex-col lg:gap-8">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="order-2 flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm lg:rotate-1"
        >
          <ScoreRing score={job.score} />
          <div>
            <p className="font-heading text-lg leading-6 font-bold">{job.scoreLabel}</p>
            <p className="text-sm text-muted-foreground">Vaga de {job.title}</p>
          </div>
        </motion.div>

        <ul className="order-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:gap-8">
          {rightAnnotations.map((annotation, index) => (
            <AnnotationCard
              key={annotation.requirement}
              annotation={annotation}
              tilt={tilts[index + 2]}
              delay={(index + 2) * 0.08}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}
