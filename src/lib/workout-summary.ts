/**
 * Pure summary maths for a finished workout: reps per movement and per
 * source, round times, and how long it ran. No React, no I/O.
 */

import { MOVEMENTS, roundSplits, ROUND_REPS, type Movement } from "@/lib/cindy";
import type { RepEventDto, RepSource } from "@/types/api";

export interface SummaryInput {
  reps: readonly Pick<RepEventDto, "movement" | "source" | "performedAt" | "voidedAt">[];
  startedAt: string | null;
  endedAt: string | null;
  timeCapSeconds: number;
}

export interface WorkoutSummary {
  /** Counted reps (not removed) per movement. */
  byMovement: Record<Movement, number>;
  /** Counted reps by camera or by hand. */
  bySource: Record<RepSource, number>;
  /** Reps taken back, live (−1) or later. */
  removed: number;
  /** Seconds per completed round. */
  splits: number[];
  /** The round that wasn't finished, if it had any reps. */
  partial: { round: number; reps: number; seconds: number } | null;
  /** How long it ran, capped at the time limit; null until it has ended. */
  durationSeconds: number | null;
  /** Ended more than a second before the time limit. */
  finishedEarly: boolean;
}

export function summarizeWorkout({ reps, startedAt, endedAt, timeCapSeconds }: SummaryInput): WorkoutSummary {
  const byMovement = Object.fromEntries(MOVEMENTS.map((m) => [m, 0])) as Record<Movement, number>;
  const bySource: Record<RepSource, number> = { camera: 0, manual: 0 };
  let removed = 0;
  for (const rep of reps) {
    if (rep.voidedAt) {
      removed++;
      continue;
    }
    byMovement[rep.movement]++;
    bySource[rep.source]++;
  }

  const counted = reps.length - removed;
  const startMs = startedAt ? Date.parse(startedAt) : null;
  const durationSeconds =
    startMs !== null && endedAt ? Math.min(Math.max(0, (Date.parse(endedAt) - startMs) / 1000), timeCapSeconds) : null;

  const splits = startedAt ? roundSplits(reps, startedAt) : [];
  const partialReps = counted % ROUND_REPS;
  let partial: WorkoutSummary["partial"] = null;
  if (partialReps > 0 && durationSeconds !== null) {
    const doneSeconds = splits.reduce((sum, s) => sum + s, 0);
    partial = { round: splits.length + 1, reps: partialReps, seconds: Math.max(0, durationSeconds - doneSeconds) };
  }

  return {
    byMovement,
    bySource,
    removed,
    splits,
    partial,
    durationSeconds,
    finishedEarly: durationSeconds !== null && durationSeconds < timeCapSeconds - 1,
  };
}

/** 0-based index of the fastest and slowest rounds; null with fewer than two rounds or when they all took the same time. */
export function fastestAndSlowest(splits: readonly number[]): { fastest: number; slowest: number } | null {
  if (splits.length < 2) return null;
  let fastest = 0;
  let slowest = 0;
  splits.forEach((s, i) => {
    if (s < splits[fastest]!) fastest = i;
    if (s > splits[slowest]!) slowest = i;
  });
  return splits[fastest] === splits[slowest] ? null : { fastest, slowest };
}
