import { Eyebrow, cardClass } from "@/components/dashboard/tile";
import { formatScore, ROUND_REPS } from "@/lib/cindy";
import { formatDay } from "@/lib/dates";
import { LEVEL_LABEL } from "@/lib/workout-labels";
import type { PersonalRecordDto, TrendPointDto, WorkoutScaling } from "@/types/api";

const LEVELS: WorkoutScaling[] = ["rx", "scaled"];
/** Line colours: Standard dark with round dots, Modified copper with square dots (shape, not only colour). */
const STROKE: Record<WorkoutScaling, string> = { rx: "stroke-night", scaled: "stroke-accent" };
const FILL: Record<WorkoutScaling, string> = { rx: "fill-night", scaled: "fill-accent" };

// Drawing area, in SVG units; the SVG scales to the card's width.
const VW = 318;
const VH = 168;
const TOP = 26;
const BOTTOM = 24;
const LEFT = 34;
const RIGHT = 14;

/**
 * Score per completed workout over time, one line per level shown, with each
 * level's best labelled. The lines are decoration for sighted users; a hidden
 * table repeats the data for screen readers.
 */
export function ProgressChart({
  trend,
  prs,
  levels,
  completedCount,
  now,
}: {
  /** Completed workouts, oldest first (the latest ones only). */
  trend: readonly TrendPointDto[];
  prs: Record<WorkoutScaling, PersonalRecordDto | null>;
  /** Levels the filter shows. */
  levels: readonly WorkoutScaling[];
  /** Every completed workout, to say when the chart shows only the latest. */
  completedCount: number;
  now: Date;
}) {
  const points = trend.filter((p) => levels.includes(p.scaling));
  const shownLevels = LEVELS.filter((l) => points.some((p) => p.scaling === l));
  const latest = points.at(-1);

  return (
    <section aria-labelledby="progress-title" className={cardClass("border border-line bg-surface")}>
      <Eyebrow aside={trend.length < completedCount ? `Latest ${points.length}` : `${points.length} completed`}>
        <span id="progress-title">Your progress</span>
      </Eyebrow>

      {points.length === 0 ? (
        <p className="mt-3 text-[15px] text-muted">
          No finished {levels.length === 1 ? `${LEVEL_LABEL[levels[0]!]} ` : ""}workouts yet. Your scores will show here.
        </p>
      ) : (
        <>
          <p className="mt-3 flex flex-wrap gap-x-[18px] gap-y-1.5">
            {shownLevels.map((level) => (
              <span key={level} className="flex items-center gap-2 text-sm text-muted">
                <svg aria-hidden width="18" height="10" viewBox="0 0 18 10">
                  <line x1="0" x2="18" y1="5" y2="5" strokeWidth="2" className={STROKE[level]} />
                  {level === "rx" ? (
                    <circle cx="9" cy="5" r="4" className={FILL[level]} />
                  ) : (
                    <rect x="5" y="1" width="8" height="8" rx="2" className={FILL[level]} />
                  )}
                </svg>
                {LEVEL_LABEL[level]}
                {prs[level] ? (
                  <>
                    {" "}
                    · best <b className="font-bold tabular-nums text-ink-strong">{formatScore(prs[level].totalReps)}</b>
                  </>
                ) : null}
              </span>
            ))}
          </p>

          <Plot points={points} levels={shownLevels} prs={prs} />

          {latest ? (
            <p className="mt-1.5 rounded-[14px] bg-sunken px-3 py-2 text-sm text-muted">
              Latest: <b className="font-bold text-ink-strong">{formatDay(latest.startedAt, now)}</b> · {LEVEL_LABEL[latest.scaling]} ·{" "}
              <b className="font-bold tabular-nums text-ink-strong">{formatScore(latest.totalReps)}</b>
            </p>
          ) : null}

          <table className="sr-only">
            <caption>Your completed workouts</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Level</th>
                <th scope="col">Score</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.workoutId}>
                  <td>{formatDay(p.startedAt, now)}</td>
                  <td>{LEVEL_LABEL[p.scaling]}</td>
                  <td>{formatScore(p.totalReps)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <p className="mt-3 border-t border-line pt-3 text-[13px] leading-normal text-muted">
        <span className="font-bold text-success-text">▲</span> / ▼ on a workout: how many reps more or fewer than your last one at the same
        level.
      </p>
    </section>
  );
}

function Plot({
  points,
  levels,
  prs,
}: {
  points: readonly TrendPointDto[];
  levels: readonly WorkoutScaling[];
  prs: Record<WorkoutScaling, PersonalRecordDto | null>;
}) {
  const times = points.map((p) => Date.parse(p.startedAt));
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  const x = (iso: string) => (t1 === t0 ? (LEFT + VW - RIGHT) / 2 : LEFT + ((Date.parse(iso) - t0) / (t1 - t0)) * (VW - LEFT - RIGHT));

  // Grid every 2 rounds (or more, so there are at most 5 lines), in rounds.
  const reps = points.map((p) => p.totalReps);
  const unit = 2 * ROUND_REPS;
  const low = Math.floor(Math.min(...reps) / unit) * unit;
  const high = Math.ceil(Math.max(...reps) / unit) * unit;
  const step = unit * Math.max(1, Math.ceil((high - low) / unit / 4));
  const yMin = low;
  const yMax = Math.max(high, low + step) + ROUND_REPS; // headroom for the best label
  const y = (v: number) => TOP + (1 - (v - yMin) / (yMax - yMin)) * (VH - TOP - BOTTOM);
  const gridLines: number[] = [];
  for (let v = yMin; v <= yMax; v += step) gridLines.push(v);

  // A label for each month in range: the first one at the left edge, the
  // others where the month starts, skipping any too close to the label
  // before it. Over more than a year, labels carry the year ("Jan 27").
  const longRange = t1 - t0 > 335 * 24 * 60 * 60 * 1000;
  const monthLabels: { key: string; x: number; label: string }[] = [];
  const cursor = new Date(t0);
  cursor.setDate(1);
  cursor.setHours(0, 0, 0, 0);
  while (cursor.getTime() <= t1 || monthLabels.length === 0) {
    const at = Math.max(LEFT, x(cursor.toISOString()));
    const last = monthLabels.at(-1);
    if (!last || at - last.x >= 36) {
      monthLabels.push({ key: cursor.toISOString(), x: at, label: cursor.toLocaleDateString(undefined, longRange ? { month: "short", year: "2-digit" } : { month: "short" }) });
    }
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return (
    <svg aria-hidden viewBox={`0 0 ${VW} ${VH}`} className="mt-1.5 block h-auto w-full overflow-visible">
      <text x="0" y="10" className="fill-muted text-[11px]">
        Rounds
      </text>
      {gridLines.map((v) => (
        <g key={v}>
          <line x1="26" x2={VW} y1={y(v)} y2={y(v)} className="stroke-line" strokeWidth="1" />
          <text x="18" y={y(v) + 4} textAnchor="end" className="fill-muted text-[11px] tabular-nums">
            {v / ROUND_REPS}
          </text>
        </g>
      ))}
      {monthLabels.map((m) => (
        <text key={m.key} x={m.x} y={VH - 4} textAnchor="middle" className="fill-muted text-xs font-medium">
          {m.label}
        </text>
      ))}

      {levels.map((level) => {
        const line = points.filter((p) => p.scaling === level);
        const bestId = prs[level]?.workoutId;
        return (
          <g key={level}>
            {line.length > 1 ? (
              <polyline
                fill="none"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                className={STROKE[level]}
                points={line.map((p) => `${x(p.startedAt)},${y(p.totalReps)}`).join(" ")}
              />
            ) : null}
            {line.map((p) => {
              const cx = x(p.startedAt);
              const cy = y(p.totalReps);
              const best = p.workoutId === bestId;
              const r = best ? 6 : 4.5;
              return (
                <g key={p.workoutId}>
                  {level === "rx" ? (
                    <circle cx={cx} cy={cy} r={r} strokeWidth="2" className={`${FILL[level]} stroke-surface`} />
                  ) : (
                    <rect x={cx - r} y={cy - r} width={r * 2} height={r * 2} rx="2" strokeWidth="2" className={`${FILL[level]} stroke-surface`} />
                  )}
                  {best ? (
                    <text
                      x={cx}
                      y={cy - 12}
                      textAnchor={cx > VW - 40 ? "end" : cx < LEFT + 30 ? "start" : "middle"}
                      className="fill-ink-strong text-xs font-bold tabular-nums"
                    >
                      Best {formatScore(p.totalReps)}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
