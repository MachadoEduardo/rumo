import { cn } from "@/shared/lib/utils";

import {
  FlightTrail,
  GroundShadow,
  ImpactMarks,
  LoopTrail,
  QuestionMark,
  Sparkles,
  SpeedMarks,
} from "./dumo-accents";
import { DumoFace } from "./dumo-faces";
import { PaperPlane } from "./paper-plane";

export type DumoState = "idle" | "processing" | "success" | "uncertain" | "error";

const PLANE_CENTER = "58 42";

const planeRotation: Record<DumoState, number> = {
  idle: 0,
  processing: 0,
  success: 0,
  uncertain: -6,
  error: 50,
};

export type DumoProps = {
  state?: DumoState;
  label?: string;
  className?: string;
};

export function Dumo({ state = "idle", label, className }: DumoProps) {
  const accessibility = label
    ? { role: "img", "aria-label": label }
    : { "aria-hidden": true as const };

  return (
    <svg
      viewBox="-36 -14 160 100"
      fill="none"
      className={cn("w-40 min-w-16", className)}
      {...accessibility}
    >
      {state === "processing" && <FlightTrail />}
      {state === "success" && <LoopTrail />}
      {state === "error" && <GroundShadow />}

      <g transform={`rotate(${planeRotation[state]} ${PLANE_CENTER})`}>
        <PaperPlane strokeWidth={2.4} />
        <DumoFace state={state} />
        {state !== "error" && <SpeedMarks />}
      </g>

      {state === "success" && <Sparkles />}
      {state === "uncertain" && <QuestionMark />}
      {state === "error" && <ImpactMarks />}
    </svg>
  );
}
