/**
 * Pure History logic: what each finished workout shows next to its score,
 * and the month groups. No React, no I/O.
 */

import type { PersonalRecordDto, WorkoutDto, WorkoutScaling } from "@/types/api";

/** How many workouts History asks for (newest first). Older ones aren't shown yet. */
export const HISTORY_LIMIT = 100;

export type RowProgress =
  | { kind: "abandoned" }
  /** The best score at its level. */
  | { kind: "best" }
  /** The first completed workout at its level. */
  | { kind: "first" }
  /** Reps more (positive) or fewer (negative) than the previous completed workout at the same level. */
  | { kind: "change"; reps: number }
  /** The same score as the previous completed workout at the same level. */
  | { kind: "same" }
  /** Not known: the previous workout at this level is older than the list goes back. */
  | { kind: "unknown" };

export interface HistoryItem {
  workout: WorkoutDto;
  progress: RowProgress;
}

const when = (w: WorkoutDto) => w.startedAt ?? w.createdAt;
const finished = (w: WorkoutDto) => w.status === "completed" || w.status === "abandoned";

/** Best completed workout per level from the list itself (the earliest wins a tie), for when stats aren't loaded. */
export function bestFromList(workouts: readonly WorkoutDto[]): Record<WorkoutScaling, string | null> {
  const best: Record<WorkoutScaling, WorkoutDto | null> = { rx: null, scaled: null };
  for (const w of [...workouts].reverse()) {
    if (w.status !== "completed") continue;
    const current = best[w.scaling];
    if (!current || w.totalReps > current.totalReps) best[w.scaling] = w;
  }
  return { rx: best.rx?.id ?? null, scaled: best.scaled?.id ?? null };
}

/**
 * Finished workouts (completed and abandoned), newest first, each with what
 * to show under its score. `workouts` is newest first; `complete` says the
 * list goes back to the very first workout (it wasn't cut at the limit).
 */
export function historyItems(
  workouts: readonly WorkoutDto[],
  bestIds: Record<WorkoutScaling, string | null>,
  complete: boolean,
): HistoryItem[] {
  const list = workouts.filter(finished);
  return list.map((workout, i) => {
    if (workout.status === "abandoned") return { workout, progress: { kind: "abandoned" } };
    if (bestIds[workout.scaling] === workout.id) return { workout, progress: { kind: "best" } };
    const previous = list.slice(i + 1).find((w) => w.status === "completed" && w.scaling === workout.scaling);
    if (previous) {
      const reps = workout.totalReps - previous.totalReps;
      return { workout, progress: reps === 0 ? { kind: "same" } : { kind: "change", reps } };
    }
    return { workout, progress: complete ? { kind: "first" } : { kind: "unknown" } };
  });
}

/**
 * Best ids from the stats when they're loaded, else from the list, but only
 * when the list is complete: a cut list may not hold the real best.
 */
export function bestIdsFrom(
  prs: Record<WorkoutScaling, PersonalRecordDto | null> | undefined,
  workouts: readonly WorkoutDto[],
  complete: boolean,
): Record<WorkoutScaling, string | null> {
  if (prs) return { rx: prs.rx?.workoutId ?? null, scaled: prs.scaled?.workoutId ?? null };
  return complete ? bestFromList(workouts) : { rx: null, scaled: null };
}

export interface MonthGroup<T> {
  /** "2026-12", stable for React keys. */
  key: string;
  /** "December 2026", in the phone's locale. */
  label: string;
  items: T[];
}

/** Groups items (already newest first) by the month they started in. */
export function groupByMonth(items: readonly HistoryItem[], locale?: string): MonthGroup<HistoryItem>[] {
  const groups: MonthGroup<HistoryItem>[] = [];
  for (const item of items) {
    const date = new Date(when(item.workout));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    let group = groups.at(-1);
    if (!group || group.key !== key) {
      group = { key, label: date.toLocaleDateString(locale, { month: "long", year: "numeric" }), items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

/** When a workout happened: its start, or when it was created if it never started. */
export const workoutDate = when;
