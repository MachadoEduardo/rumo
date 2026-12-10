"use client";

import { motion, type Variants } from "motion/react";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

export const popIn: Variants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: (delay: number) => ({
    opacity: 1,
    scale: 1,
    transition: { delay, duration: 0.25, ease: "easeOut" },
  }),
};

type IllustrationFrameProps = {
  children: ReactNode;
  className?: string;
};

export function IllustrationFrame({ children, className }: IllustrationFrameProps) {
  return (
    <motion.div
      aria-hidden="true"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.6 }}
      className={cn("h-44 overflow-hidden rounded-xl bg-surface p-4", className)}
    >
      {children}
    </motion.div>
  );
}
