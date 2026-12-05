import { Trophy } from "lucide-react";
import Link from "next/link";
import { formatScore, toScore } from "@/lib/cindy";
import { compareToBest } from "@/lib/dashboard";
import { formatDay } from "@/lib/dates";
import { LEVEL_LABEL } from "@/lib/workout-labels";
import type { PersonalRecordDto, TrendPointDto } from "@/types/api";
import { Eyebrow, LevelTag, TileFooter, tileClass } from "./tile";

interface LastWorkoutTileProps {
  last: TrendPointDto;
  /** Best score at the same level as `last`. */
  best: PersonalRecordDto | null;
  now: Date;
}

/**
 * The most recent completed workout, compared with the best score at the same
 * level. The ring is the last score as a share of that best; the percentage
 * always says what it is a share of, and the gap in reps is spelled out.
 */
export function LastWorkoutTile({ last, best, now }: LastWorkoutTileProps) {
  const comparison = compareToBest(last, best);
  const level = LEVEL_LABEL[last.scaling];
  const { rounds, extraReps } = toScore(last.totalReps);
  const isBest = comparison.kind !== "below";

  const verdict =
    comparison.kind === "new_best"
      ? `Your best ${level} score so far.`
      : comparison.kind === "equal"
        ? `Matched your best ${level} score.`
        : `${comparison.repsShort} reps short of your best ${level} score, ${formatScore(best?.totalReps ?? 0)}.`;

  return (
    <Link
      href={`/workouts/${last.workoutId}/summary`}
      aria-label={`Last workout, ${formatDay(last.startedAt, now)}: ${rounds} rounds and ${extraReps} reps, ${level}. ${verdict} See the summary.`}
      className={tileClass("col-span-2")}
    >
      <Eyebrow aside={formatDay(last.startedAt, now)}>Last workout</Eyebrow>
      <span className="mt-3.5 flex items-center gap-[18px]">
        <ScoreRing
          percent={comparison.kind === "below" ? comparison.percent : 100}
          tone={isBest ? "best" : "below"}
          value={comparison.kind === "below" ? `${comparison.percent}%` : "Best"}
          caption={comparison.kind === "below" ? "of your best" : comparison.kind === "equal" ? "matched" : "so far"}
        />
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[44px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink-strong">
              {formatScore(last.totalReps)}
            </span>
            <LevelTag>{level}</LevelTag>
          </span>
          <span className="mt-1 block text-[13px] text-muted">
            {rounds} rounds · {extraReps} reps
          </span>
          {comparison.kind === "new_best" ? (
            <span className="mt-2 inline-flex h-7 items-center gap-1.5 rounded-full bg-success-tint px-2.5 text-[13px] font-bold text-success-text">
              <Trophy size={15} strokeWidth={2.25} aria-hidden />
              New best score
            </span>
          ) : comparison.kind === "equal" ? (
            <span className="mt-2 block text-[15px] leading-snug text-muted">
              <b className="font-bold text-ink">Matched</b> your best {level} score
            </span>
          ) : (
            <span className="mt-2 block text-[15px] leading-snug text-muted">
              <b className="font-bold text-ink">{comparison.repsShort} reps</b> short of your best {level} score,{" "}
              {formatScore(best?.totalReps ?? 0)}
            </span>
          )}
        </span>
      </span>
      <TileFooter>See summary</TileFooter>
    </Link>
  );
}

const RADIUS = 48;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** 112 px ring: `percent` filled, with a value and a caption in the middle. Decorative (the tile's label says it all). */
function ScoreRing({
  percent,
  tone,
  value,
  caption,
}: {
  percent: number;
  tone: "best" | "below";
  value: string;
  caption: string;
}) {
  const filled = Math.min(100, Math.max(0, percent));
  return (
    <span aria-hidden className="relative size-28 shrink-0">
      <svg width="112" height="112" viewBox="0 0 112 112" className="-rotate-90">
        <circle cx="56" cy="56" r={RADIUS} fill="none" strokeWidth="12" className="stroke-sunken" />
        <circle
          cx="56"
          cy="56"
          r={RADIUS}
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - filled / 100)}
          className={tone === "best" ? "stroke-success" : "stroke-accent"}
        />
      </svg>
      <span className="absolute inset-0 grid place-content-center text-center">
        <span
          className={
            tone === "best"
              ? "text-[26px] font-bold leading-none tracking-[-0.03em] text-success"
              : "text-[28px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink-strong"
          }
        >
          {value}
        </span>
        <span className="mt-1 text-xs font-medium text-muted">{caption}</span>
      </span>
    </span>
  );
}
