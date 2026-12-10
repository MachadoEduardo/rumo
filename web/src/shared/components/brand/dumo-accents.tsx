const accentStroke = {
  className: "stroke-brand-600",
  strokeWidth: 2,
  strokeLinecap: "round",
} as const;

export function SpeedMarks() {
  return <path d="M99 5 L101 11 M108 6 L104.5 11.5" {...accentStroke} strokeWidth={2.6} />;
}

export function FlightTrail() {
  return <path d="M-30 52 C -18 68, -4 66, 8 50" {...accentStroke} strokeDasharray="4 4" />;
}

export function LoopTrail() {
  return (
    <path
      d="M-32 62 C -22 70, -8 70, -6 60 C -4 50, -16 50, -14 60 C -12 70, 2 70, 10 56"
      {...accentStroke}
      strokeDasharray="4 4"
    />
  );
}

function Sparkle({ x, y, size }: { x: number; y: number; size: number }) {
  const s = size;
  const k = size * 0.17;
  return (
    <path
      d={`M${x} ${y - s} Q${x + k} ${y - k} ${x + s} ${y} Q${x + k} ${y + k} ${x} ${y + s} Q${x - k} ${y + k} ${x - s} ${y} Q${x - k} ${y - k} ${x} ${y - s} Z`}
      className="fill-brand-600"
    />
  );
}

export function Sparkles() {
  return (
    <g>
      <Sparkle x={16} y={0} size={6} />
      <Sparkle x={118} y={0} size={8} />
      <Sparkle x={114} y={51} size={5} />
    </g>
  );
}

export function QuestionMark() {
  return (
    <g className="stroke-navy fill-navy">
      <path
        d="M112 -4 C112 -10, 122 -10, 122 -4 C122 0, 117 0.5, 117 5"
        fill="none"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <circle cx="117" cy="10.5" r="1.6" stroke="none" />
    </g>
  );
}

export function GroundShadow() {
  return <ellipse cx="96" cy="66" rx="26" ry="3.2" className="fill-brand-100" />;
}

export function ImpactMarks() {
  return <path d="M116 54 L122 49 M118 60 L125 59" {...accentStroke} strokeWidth={2.2} />;
}
