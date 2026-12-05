/**
 * Pure dashboard logic: which workout is still open, and how the last
 * workout compares with the best score at the same level. No React, no I/O.
 */

import type { PersonalRecordDto, TrendPointDto, WorkoutDto } from "@/types/api";

/** The newest workout that is still being set up or is running, if any. Expects newest first. */
export function findOpenWorkout(workouts: readonly WorkoutDto[]): WorkoutDto | null {
  return workouts.find((w) => w.status === "in_progress" || w.status === "setup") ?? null;
}

export type BestComparison =
  /** This workout is the best score at its level (or the first one). */
  | { kind: "new_best" }
  /** Same total as an earlier best (the earlier one keeps the record). */
  | { kind: "equal" }
  /** Below the best: `percent` is rounded down, so 99.6 never shows as 100. */
  | { kind: "below"; percent: number; repsShort: number };

/** Compares a completed workout with the best one at the same level. */
export function compareToBest(last: TrendPointDto, best: PersonalRecordDto | null): BestComparison {
  if (!best || best.workoutId === last.workoutId || last.totalReps > best.totalReps) return { kind: "new_best" };
  if (last.totalReps === best.totalReps) return { kind: "equal" };
  return {
    kind: "below",
    percent: best.totalReps === 0 ? 0 : Math.floor((last.totalReps / best.totalReps) * 100),
    repsShort: best.totalReps - last.totalReps,
  };
}

/**
 * How many recent workouts the dashboard and the navbar menu ask for. They
 * share one query (same key), and an open workout is always among the newest.
 */
export const RECENT_WORKOUT_LIMIT = 5;
