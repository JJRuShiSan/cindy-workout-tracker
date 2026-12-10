import type { TrendPointDto } from "@/types/api";
import { ROUND_REPS } from "@/lib/cindy";

// Plot area inside the 354 × 138 card (Figma): x 36 to 338, y 16 to 105.
const W = 354;
const H = 138;
const PLOT = { left: 36, right: 338, top: 16, bottom: 105 } as const;
const GRID_LINES = 4;

/**
 * "Your Progress Over Time" (docs/design/summary.png): rounds per finished
 * workout at this workout's level, oldest to newest, as one line. Kept simple for now (the owner may
 * replace it): no axis numbers, the month(s) under it.
 */
export function ProgressChart({ trend }: { trend: readonly TrendPointDto[] }) {
  const rounds = trend.map((p) => p.totalReps / ROUND_REPS);
  const max = Math.max(1, ...rounds);
  const x = (i: number) =>
    rounds.length === 1 ? (PLOT.left + PLOT.right) / 2 : PLOT.left + (i / (rounds.length - 1)) * (PLOT.right - PLOT.left);
  const y = (r: number) => PLOT.bottom - (r / max) * (PLOT.bottom - PLOT.top);
  const points = rounds.map((r, i) => `${x(i)},${y(r)}`).join(" ");
  const label =
    rounds.length < 2
      ? "Not enough workouts yet to show progress."
      : `Rounds per workout, oldest to newest: ${rounds.map((r) => Math.floor(r)).join(", ")}.`;

  return (
    <div className="relative h-[138px] rounded-md bg-surface">
      <svg viewBox={`0 0 ${W} ${H}`} className="size-full" role="img" aria-label={label}>
        {Array.from({ length: GRID_LINES + 1 }, (_, i) => {
          const gy = PLOT.top + (i / GRID_LINES) * (PLOT.bottom - PLOT.top);
          return <line key={i} x1={PLOT.left} x2={PLOT.right} y1={gy} y2={gy} className="stroke-secondary" strokeWidth={1} />;
        })}
        <line x1={PLOT.left} x2={PLOT.left} y1={PLOT.top} y2={PLOT.bottom} className="stroke-secondary" strokeWidth={1} />
        <line x1={PLOT.right} x2={PLOT.right} y1={PLOT.top} y2={PLOT.bottom} className="stroke-secondary" strokeWidth={1} />
        {rounds.length >= 2 ? <polyline points={points} fill="none" className="stroke-text" strokeWidth={1.5} /> : null}
        {rounds.map((r, i) => (
          <circle key={trend[i]!.workoutId} cx={x(i)} cy={y(r)} r={2.5} className="fill-text" />
        ))}
        <text
          x={-(PLOT.top + PLOT.bottom) / 2}
          y={22}
          transform="rotate(-90)"
          textAnchor="middle"
          className="fill-accent text-caption"
        >
          Rounds
        </text>
        <text x={(PLOT.left + PLOT.right) / 2} y={124} textAnchor="middle" className="fill-accent text-caption">
          {monthsLabel(trend)}
        </text>
      </svg>
    </div>
  );
}

/** "December", "November – December", or with years when they differ ("December 2025 – March 2026"). */
function monthsLabel(trend: readonly TrendPointDto[]): string {
  const first = trend[0];
  const last = trend.at(-1);
  if (!first || !last) return "No finished workouts yet";
  const a = new Date(first.startedAt);
  const b = new Date(last.startedAt);
  const withYear = a.getFullYear() !== b.getFullYear();
  const fmt = (d: Date) => d.toLocaleDateString(undefined, withYear ? { month: "long", year: "numeric" } : { month: "long" });
  const left = fmt(a);
  const right = fmt(b);
  return left === right ? left : `${left} – ${right}`;
}
