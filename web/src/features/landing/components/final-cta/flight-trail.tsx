"use client";

import { motion } from "motion/react";

const TRAIL_PATH =
  "M10 170 C 80 170, 120 60, 200 90 C 260 112, 250 150, 220 140 C 190 130, 230 60, 390 30";

export function FlightTrail() {
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 400 200"
      fill="none"
      initial="hidden"
      whileInView="visible"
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
          visible: { pathLength: 1, transition: { duration: 1.6, ease: "easeInOut" } },
        }}
      />
      <motion.circle
        cx="390"
        cy="30"
        r="6"
        fill="white"
        variants={{
          hidden: { opacity: 0, scale: 0 },
          visible: { opacity: 1, scale: 1, transition: { delay: 1.5, duration: 0.25 } },
        }}
      />
    </motion.svg>
  );
}
