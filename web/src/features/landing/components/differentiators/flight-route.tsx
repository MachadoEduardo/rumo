"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";

import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";

const FIRST_STOP = "0%";
const LAST_STOP = "70%";

export function FlightRoute({ children }: { children: ReactNode }) {
  const routeRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: routeRef,
    offset: ["start 0.85", "end 0.45"],
  });
  const travelledDistance = useTransform(scrollYProgress, [0, 1], [FIRST_STOP, LAST_STOP]);

  return (
    <div ref={routeRef} className="relative">
      <motion.div
        style={{ left: prefersReducedMotion ? FIRST_STOP : travelledDistance }}
        className="pointer-events-none absolute top-0 hidden -translate-x-1/4 lg:block"
      >
        <AnimatedDumo className="w-28" />
      </motion.div>
      {children}
    </div>
  );
}
