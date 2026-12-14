import type { Movement } from "@/lib/cindy";

/** The movement detection runs on: the debug picker's, when set (and debug is on), else the workout's. */
export function detectionMovement(next: Movement, debug: boolean, picked: Movement | null): Movement {
  return debug && picked ? picked : next;
}

/** A debug override makes reps test-only: they are shown, never logged to the workout. */
export function isTestOverride(debug: boolean, picked: Movement | null): boolean {
  return debug && picked !== null;
}
