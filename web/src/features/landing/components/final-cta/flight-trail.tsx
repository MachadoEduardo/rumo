"use client";

import { motion, useReducedMotion, type Transition } from "motion/react";

const TRAIL_PATH =
  "M10 170 C 80 170, 120 60, 200 90 C 260 112, 250 150, 220 140 C 190 130, 230 60, 390 30";

const cycle: Transition = {
  duration: 5,
  ease: "easeInOut",
  repeat: Infinity,
  repeatDelay: 0.4,
};

export function FlightTrail() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 400 200"
      fill="none"
      initial="hidden"
      whileInView={prefersReducedMotion ? "drawn" : "looping"}
      viewport={{ once: true, amount: 0.5 }}
      className="pointer-events-none absolute top-1/2 right-6 hidden w-[42%] -translate-y-1/2 lg:block"
    >
      <motion.path
        d={TRAIL_PATH}
        stroke="white"
        strokeOpacity={0.35}
        strokeWidth={2.5}
        strokeLinecap="round"
        variants={{
          hidden: { pathLength: 0 },
          drawn: { pathLength: 1, transition: { duration: 0 } },
          looping: {
            pathLength: [0, 1, 1, 0],
            transition: { ...cycle, times: [0, 0.45, 0.55, 1] },
          },
        }}
      />
      <motion.circle
        cx="390"
        cy="30"
        r="6"
        fill="white"
        variants={{
          hidden: { opacity: 0 },
          drawn: { opacity: 1, transition: { duration: 0 } },
          looping: {
            opacity: [0, 0, 1, 1, 0, 0],
            transition: { ...cycle, times: [0, 0.42, 0.46, 0.55, 0.6, 1] },
          },
        }}
      />
    </motion.svg>
  );
}
