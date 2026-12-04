/**
 * Pure Cindy math. No I/O.
 *
 * This is the ONLY place in app code that knows the round structure
 * (5 pull-ups, 10 push-ups, 15 air squats) and the time cap. Everything else
 * imports from here. (The database triggers mirror these numbers in SQL.)
 */

export const MOVEMENTS = ["pull_up", "push_up", "squat"] as const;
export type Movement = (typeof MOVEMENTS)[number];

export interface RoundStep {
  movement: Movement;
  reps: number;
  label: string;
  shortLabel: string;
}

export const ROUND: readonly RoundStep[] = [
  { movement: "pull_up", reps: 5, label: "Pull-ups", shortLabel: "Pull" },
  { movement: "push_up", reps: 10, label: "Push-ups", shortLabel: "Push" },
  { movement: "squat", reps: 15, label: "Air squats", shortLabel: "Squat" },
] as const;

/** Reps in one full round (30). */
export const ROUND_REPS = ROUND.reduce((sum, step) => sum + step.reps, 0);

/** Default time cap: 20 minutes. */
export const TIME_CAP_SECONDS = 20 * 60;

/** Grace period after the cap during which the final full-set tap is still accepted. */
export const FINAL_TAP_GRACE_SECONDS = 15;

/** Countdown thresholds (seconds left) that trigger a warning. */
export const WARNING_THRESHOLDS = [60, 10] as const;

export function stepFor(movement: Movement): RoundStep {
  const step = ROUND.find((s) => s.movement === movement);
  if (!step) throw new Error(`Unknown movement: ${movement}`);
  return step;
}

export function setSizeFor(movement: Movement): number {
  return stepFor(movement).reps;
}

export interface NextMovement extends RoundStep {
  /** Index of the step in ROUND (0, 1, 2). */
  index: number;
  /** Reps already done in the current set (non-zero only after a partial). */
  repsIntoSet: number;
  /** Reps still to do in the current set. */
  repsRemaining: number;
  /** 1-based number of the round in progress. */
  round: number;
}

/** The movement expected next, derived from total reps only. */
export function nextMovement(totalReps: number): NextMovement {
  assertReps(totalReps);
  const intoRound = totalReps % ROUND_REPS;
  let start = 0;
  for (let index = 0; index < ROUND.length; index++) {
    const step = ROUND[index]!;
    if (intoRound < start + step.reps) {
      const repsIntoSet = intoRound - start;
      return {
        ...step,
        index,
        repsIntoSet,
        repsRemaining: step.reps - repsIntoSet,
        round: Math.floor(totalReps / ROUND_REPS) + 1,
      };
    }
    start += step.reps;
  }
  // Unreachable: intoRound is always < ROUND_REPS.
  throw new Error("Invalid round definition");
}

export interface Score {
  rounds: number;
  extraReps: number;
}

export function toScore(totalReps: number): Score {
  assertReps(totalReps);
  return {
    rounds: Math.floor(totalReps / ROUND_REPS),
    extraReps: totalReps % ROUND_REPS,
  };
}

/** "14+12" */
export function formatScore(totalReps: number): string {
  const { rounds, extraReps } = toScore(totalReps);
  return `${rounds}+${extraReps}`;
}

/** "14 rounds + 12 reps" */
export function formatScoreLong(totalReps: number): string {
  const { rounds, extraReps } = toScore(totalReps);
  const r = `${rounds} ${rounds === 1 ? "round" : "rounds"}`;
  const e = `${extraReps} ${extraReps === 1 ? "rep" : "reps"}`;
  return `${r} + ${e}`;
}

/** Whether a partial set of `reps` is valid given the current total. */
export function isValidPartial(totalReps: number, reps: number): boolean {
  const next = nextMovement(totalReps);
  return Number.isInteger(reps) && reps > 0 && reps < next.repsRemaining;
}

export interface SplitEvent {
  reps: number;
  createdAt: Date | string;
  voidedAt?: Date | string | null;
}

/**
 * Seconds taken by each completed round, in order.
 * Voided events are ignored. Events must be in chronological order.
 */
export function roundSplits(events: readonly SplitEvent[], startedAt: Date | string): number[] {
  const splits: number[] = [];
  let total = 0;
  let roundStart = new Date(startedAt).getTime();
  for (const event of events) {
    if (event.voidedAt) continue;
    total += event.reps;
    if (total > 0 && total % ROUND_REPS === 0) {
      const at = new Date(event.createdAt).getTime();
      splits.push(Math.max(0, Math.round((at - roundStart) / 1000)));
      roundStart = at;
    }
  }
  return splits;
}

/** Seconds left on the clock; never negative. */
export function secondsRemaining(
  startedAt: Date | string,
  timeCapSeconds: number,
  nowMs: number,
): number {
  const endMs = new Date(startedAt).getTime() + timeCapSeconds * 1000;
  return Math.max(0, (endMs - nowMs) / 1000);
}

function assertReps(totalReps: number): void {
  if (!Number.isInteger(totalReps) || totalReps < 0) {
    throw new Error(`totalReps must be a non-negative integer, got ${totalReps}`);
  }
}
