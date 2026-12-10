import { DirectionsRun } from "@/components/icons";
import { cn } from "@/lib/utils";

const SIZE = 141;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * The ring on the best-score card (141 px, 8 px accent stroke from the top,
 * clockwise) with the runner inside. 120 px on phones 360 px wide or less, so
 * "rounds" still fits beside it.
 */
export function ProgressRing({ fraction, className }: { fraction: number; className?: string }) {
  const filled = Math.min(Math.max(fraction, 0), 1) * CIRCUMFERENCE;
  return (
    <span aria-hidden className={cn("size-[141px] max-[360px]:size-[120px]", className)}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full -rotate-90">
        {filled > 0 ? (
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${filled} ${CIRCUMFERENCE}`}
          />
        ) : null}
      </svg>
      <DirectionsRun size={46} className="absolute inset-0 m-auto" />
    </span>
  );
}
