import type { ReactNode } from "react";

import type { DumoState } from "./dumo";

function Cheeks() {
  return (
    <g className="fill-brand-200">
      <ellipse cx="50" cy="45" rx="4" ry="2.5" />
      <ellipse cx="78.5" cy="40.5" rx="3.4" ry="2.2" />
    </g>
  );
}

function OpenEyes() {
  return (
    <g className="fill-navy">
      <ellipse cx="56" cy="37.5" rx="2.8" ry="3.8" />
      <ellipse cx="74" cy="34.5" rx="2.8" ry="3.8" />
    </g>
  );
}

function WideEyes() {
  return (
    <g className="fill-navy">
      <ellipse cx="56" cy="37.5" rx="3.2" ry="3.4" />
      <ellipse cx="74" cy="34.5" rx="3.2" ry="3.4" />
    </g>
  );
}

function SmilingEyes() {
  return (
    <path
      d="M52.5 38.5 Q56 33 59.5 38.5 M70.5 35.5 Q74 30 77.5 35.5"
      className="stroke-navy"
      strokeWidth={2}
      strokeLinecap="round"
    />
  );
}

function Mouth({ d }: { d: string }) {
  return <path d={d} className="stroke-navy" strokeWidth={2} strokeLinecap="round" />;
}

const faces: Record<DumoState, () => ReactNode> = {
  idle: () => (
    <>
      <OpenEyes />
      <Mouth d="M61 42 Q65.5 47 70 41" />
    </>
  ),
  processing: () => (
    <>
      <OpenEyes />
      <Mouth d="M61.5 42.5 L69.5 41.5" />
    </>
  ),
  success: () => (
    <>
      <SmilingEyes />
      <path
        d="M60.5 41.5 Q65.5 49 70.5 40.5 Z"
        className="fill-navy stroke-navy"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </>
  ),
  uncertain: () => (
    <>
      <OpenEyes />
      <circle cx="65.5" cy="43" r="1.9" className="fill-navy" />
    </>
  ),
  error: () => (
    <>
      <WideEyes />
      <Mouth d="M59.5 44 q2.25 -2.5 4.5 0 t4.5 0 t3 -1" />
    </>
  ),
};

export function DumoFace({ state }: { state: DumoState }) {
  const Face = faces[state];
  return (
    <g>
      <Cheeks />
      <Face />
    </g>
  );
}
