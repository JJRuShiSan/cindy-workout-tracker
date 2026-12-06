/**
 * Pure Cindy math. No I/O, no React.
 *
 * The ONLY place that knows the round (5 pull-ups, 10 push-ups, 15 air squats)
 * and the time cap. Never hard-code 30, 5, 10, 15 or 1200 anywhere else.
 */

export const MOVEMENTS = ["pull_up", "push_up", "squat"] as const;
export type Movement = (typeof MOVEMENTS)[number];

export interface RoundStep {
  movement: Movement;
  reps: number;
  label: string;
}

/** One round of Cindy, in order. */
export const ROUND: readonly RoundStep[] = [
  { movement: "pull_up", reps: 5, label: "Pull-ups" },
  { movement: "push_up", reps: 10, label: "Push-ups" },
  { movement: "squat", reps: 15, label: "Air squats" },
];

/** Reps in one round (30). */
export const ROUND_REPS = ROUND.reduce((sum, step) => sum + step.reps, 0);

/** 20 minutes. */
export const TIME_CAP_SECONDS = 20 * 60;

export interface NextMovement extends RoundStep {
  /** Reps already done in the current set. */
  repsIntoSet: number;
  /** Reps left in the current set. */
  repsRemaining: number;
  /** 1-based round in progress. */
  round: number;
}

export interface Score {
  rounds: number;
  extraReps: number;
}

/**
 * The movement expected next, derived from total reps only.
 * 0–4 → pull-ups, 5–14 → push-ups, 15–29 → squats (mod 30).
 */
export function nextMovement(totalReps: number): NextMovement {
  assertReps(totalReps);
  const intoRound = totalReps % ROUND_REPS;
  let start = 0;
  for (const step of ROUND) {
    if (intoRound < start + step.reps) {
      const repsIntoSet = intoRound - start;
      return {
        ...step,
        repsIntoSet,
        repsRemaining: step.reps - repsIntoSet,
        round: Math.floor(totalReps / ROUND_REPS) + 1,
      };
    }
    start += step.reps;
  }
  throw new Error("Invalid ROUND definition");
}

/** rounds = total / 30, extraReps = total % 30. */
export function toScore(totalReps: number): Score {
  assertReps(totalReps);
  return { rounds: Math.floor(totalReps / ROUND_REPS), extraReps: totalReps % ROUND_REPS };
}

/** "14+12" */
export function formatScore(totalReps: number): string {
  const { rounds, extraReps } = toScore(totalReps);
  return `${rounds}+${extraReps}`;
}

export interface SplitRep {
  performedAt: Date | string;
  voidedAt?: Date | string | null;
}

/**
 * Seconds taken by each completed round. Voided reps are ignored. A round
 * ends at the time of its last rep; the first one is timed from the start.
 * Expects the reps in the order they count.
 */
export function roundSplits(reps: readonly SplitRep[], startedAt: Date | string): number[] {
  const splits: number[] = [];
  let roundStart = new Date(startedAt).getTime();
  let counted = 0;
  for (const rep of reps) {
    if (rep.voidedAt) continue;
    counted++;
    if (counted % ROUND_REPS !== 0) continue;
    const end = new Date(rep.performedAt).getTime();
    splits.push(Math.max(0, (end - roundStart) / 1000));
    roundStart = end;
  }
  return splits;
}

function assertReps(totalReps: number): void {
  if (!Number.isInteger(totalReps) || totalReps < 0) {
    throw new Error(`totalReps must be a non-negative integer, got ${totalReps}`);
  }
}

/** Countdown warnings (seconds left). */
export const WARNING_SECONDS = { oneMinute: 60, final: 10 } as const;

/** Seconds between pressing Start and the clock starting: time to walk to the bar. */
export const GET_READY_SECONDS = 10;

/**
 * What the rep that brought the total to `totalReps` finished, if anything:
 * the last rep of a round, of a movement's set, or nothing special.
 */
export function repMilestone(totalReps: number): "round" | "set" | null {
  assertReps(totalReps);
  if (totalReps === 0) return null;
  if (totalReps % ROUND_REPS === 0) return "round";
  return nextMovement(totalReps).repsIntoSet === 0 ? "set" : null;
}
