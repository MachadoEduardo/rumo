type ScoreTone = "success" | "warning" | "danger";

const toneClasses: Record<ScoreTone, { track: string; bar: string }> = {
  success: { track: "stroke-success-bg", bar: "stroke-success" },
  warning: { track: "stroke-warning-bg", bar: "stroke-warning" },
  danger: { track: "stroke-danger-bg", bar: "stroke-danger" },
};

function toneForScore(score: number): ScoreTone {
  if (score >= 75) return "success";
  if (score >= 50) return "warning";
  return "danger";
}

const RADIUS = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type ScoreRingProps = {
  score: number;
};

export function ScoreRing({ score }: ScoreRingProps) {
  const tone = toneClasses[toneForScore(score)];
  const filledLength = (CIRCUMFERENCE * score) / 100;

  return (
    <div role="img" aria-label={`Nota ${score} de 100`} className="relative size-24 shrink-0">
      <svg viewBox="0 0 80 80" fill="none" className="size-full -rotate-90">
        <circle cx="40" cy="40" r={RADIUS} strokeWidth={7} className={tone.track} />
        <circle
          cx="40"
          cy="40"
          r={RADIUS}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={`${filledLength} ${CIRCUMFERENCE}`}
          className={tone.bar}
        />
      </svg>
      <div
        aria-hidden="true"
        className="absolute inset-0 flex flex-col items-center justify-center"
      >
        <span className="font-heading text-3xl leading-none font-extrabold text-foreground">
          {score}
        </span>
        <span className="text-xs text-muted-foreground">de 100</span>
      </div>
    </div>
  );
}
