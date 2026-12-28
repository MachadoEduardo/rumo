/** How good a score is. The API decides, so the limits exist only there. */
export type ScoreBand = "good" | "average" | "low";

const bandClasses: Record<ScoreBand, { track: string; bar: string }> = {
  good: { track: "stroke-success-bg", bar: "stroke-success" },
  average: { track: "stroke-warning-bg", bar: "stroke-warning" },
  low: { track: "stroke-danger-bg", bar: "stroke-danger" },
};

const RADIUS = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type ScoreRingProps = {
  score: number;
  band: ScoreBand;
};

export function ScoreRing({ score, band }: ScoreRingProps) {
  const colors = bandClasses[band];
  const filledLength = (CIRCUMFERENCE * score) / 100;

  return (
    <div role="img" aria-label={`Nota ${score} de 100`} className="relative size-24 shrink-0">
      <svg viewBox="0 0 80 80" fill="none" className="size-full -rotate-90">
        <circle cx="40" cy="40" r={RADIUS} strokeWidth={7} className={colors.track} />
        <circle
          cx="40"
          cy="40"
          r={RADIUS}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={`${filledLength} ${CIRCUMFERENCE}`}
          className={colors.bar}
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
