import { NotebookPen, Trophy } from "@/components/icons";
import Link from "next/link";
import { LevelTag, tileClass } from "@/components/dashboard/tile";
import { formatScore, toScore } from "@/lib/cindy";
import { formatDay, formatTime } from "@/lib/dates";
import { workoutDate, type HistoryItem } from "@/lib/history";
import { cn } from "@/lib/utils";
import { LEVEL_LABEL } from "@/lib/workout-labels";

/**
 * One finished workout: the day, level and time on the left; the score and
 * how it compares on the right; the note, if any, under a hairline. The whole
 * card opens the workout's summary.
 */
export function HistoryRow({ item, now }: { item: HistoryItem; now: Date }) {
  const { workout, progress } = item;
  const level = LEVEL_LABEL[workout.scaling];
  const date = workoutDate(workout);
  const day = formatDay(date, now);
  const abandoned = progress.kind === "abandoned";
  const { rounds, extraReps } = toScore(workout.totalReps);

  return (
    <Link
      href={`/workouts/${workout.id}/summary`}
      className={
        abandoned
          ? cn(
              "flex flex-col rounded-md border-2 border-dashed border-secondary px-[18px] py-3.5 text-left active:bg-surface",
              "focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary",
            )
          : tileClass("py-3.5 pl-[18px] pr-4")
      }
    >
      <span className="flex items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className={cn("block text-h2  tracking-[-0.01em]", abandoned ? "text-secondary" : "text-text")}>{day}</span>
          <span className="mt-1.5 flex items-center gap-2 text-caption text-secondary">
            <LevelTag>{level}</LevelTag>
            <span className="tabular-nums">{formatTime(date)}</span>
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="sr-only">
            {rounds} {rounds === 1 ? "round" : "rounds"} and {extraReps} {extraReps === 1 ? "rep" : "reps"}
          </span>
          <span
            aria-hidden
            className={cn(
              "block text-[32px] leading-none tracking-[-0.03em] tabular-nums",
              abandoned ? " text-secondary" : " text-text",
            )}
          >
            {formatScore(workout.totalReps)}
          </span>
          <Progress item={item} />
        </span>
      </span>
      {workout.notes ? (
        <span className="mt-3 flex items-center gap-2 border-t border-surface pt-2.5 text-caption text-secondary">
          <NotebookPen size={15} strokeWidth={2.2} aria-hidden className="shrink-0 text-accent" />
          <span className="sr-only">Note: </span>
          <span className="min-w-0 truncate">{workout.notes}</span>
        </span>
      ) : null}
    </Link>
  );
}

function Progress({ item }: { item: HistoryItem }) {
  const { progress } = item;
  const level = LEVEL_LABEL[item.workout.scaling];
  switch (progress.kind) {
    case "abandoned":
      return (
        <span className="mt-1.5 inline-flex h-[26px] items-center rounded-full bg-primary px-2.5 text-[13px] text-text">
          Abandoned
        </span>
      );
    case "best":
      return (
        <span className="mt-1.5 inline-flex h-[26px] items-center gap-1.5 rounded-full bg-accent-tint px-2.5 text-[13px] text-accent">
          <Trophy size={14} strokeWidth={2.2} aria-hidden />
          Best<span className="sr-only"> {level} score</span>
        </span>
      );
    case "first":
      return <span className="mt-[7px] flex h-6 items-center justify-end text-caption text-secondary">First {level}</span>;
    case "same":
      return <span className="mt-[7px] flex h-6 items-center justify-end text-caption text-secondary">Same as last time</span>;
    case "change": {
      const up = progress.reps > 0;
      const n = Math.abs(progress.reps);
      return (
        <span className={cn("mt-[7px] flex h-6 items-center justify-end gap-1 text-caption  tabular-nums", up ? "text-accent" : "text-secondary")}>
          <span aria-hidden className="text-[11px]">
            {up ? "▲" : "▼"}
          </span>
          {n} {n === 1 ? "rep" : "reps"}
          <span className="sr-only">
            {up ? "more" : "fewer"} than your last {level} workout
          </span>
        </span>
      );
    }
    default:
      return null;
  }
}
