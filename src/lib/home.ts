/**
 * Pure Home logic: the best score to show, and how far a score is into its
 * next round. No React, no I/O.
 */

import { ROUND_REPS, toScore } from "@/lib/cindy";
import type { PersonalRecordDto, WorkoutDto, WorkoutScaling } from "@/types/api";

/** How many finished workouts Home lists (newest first). */
export const HOME_HISTORY_LIMIT = 100;

/**
 * The higher of the two best scores (Standard wins a tie), or null before the
 * first finished workout. Open question (owner, 2026-12-10): Modified may be
 * removed; until then Home shows the higher of the two.
 */
export function overallBest(prs: Record<WorkoutScaling, PersonalRecordDto | null>): PersonalRecordDto | null {
  const { rx, scaled } = prs;
  if (!rx) return scaled;
  if (!scaled) return rx;
  return scaled.totalReps > rx.totalReps ? scaled : rx;
}

/** Reps done in the unfinished round, as a share of a round (0 to just under 1). */
export function nextRoundProgress(totalReps: number): number {
  return toScore(totalReps).extraReps / ROUND_REPS;
}

/** "only 2 reps remaining" to finish the next round, or "full set reached" when the score is whole rounds (not zero). */
export function repsRemainingText(totalReps: number): string {
  const { extraReps } = toScore(totalReps);
  if (totalReps > 0 && extraReps === 0) return "full set reached";
  const left = ROUND_REPS - extraReps;
  return `only ${left} ${left === 1 ? "rep" : "reps"} remaining`;
}

/** "9 rounds" / "1 round". */
export function roundsText(totalReps: number): string {
  const { rounds } = toScore(totalReps);
  return `${rounds} ${rounds === 1 ? "round" : "rounds"}`;
}

/** "9 rounds and 25 reps", for screen readers. */
export function scoreWords(totalReps: number): string {
  const { extraReps } = toScore(totalReps);
  return `${roundsText(totalReps)} and ${extraReps} ${extraReps === 1 ? "rep" : "reps"}`;
}

/** Whether an in-progress workout's time cap has passed at `nowMs`. */
export function isPastCap(workout: Pick<WorkoutDto, "startedAt" | "timeCapSeconds">, nowMs: number): boolean {
  return workout.startedAt !== null && Date.parse(workout.startedAt) + workout.timeCapSeconds * 1000 <= nowMs;
}
