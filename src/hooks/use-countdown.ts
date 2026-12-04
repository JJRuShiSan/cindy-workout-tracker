"use client";

/** Derived countdown: started_at + time_cap_seconds − now. Never stored in state. */
export function useCountdown(_startedAt: string | null, _timeCapSeconds: number): {
  secondsLeft: number;
  isOver: boolean;
} {
  // TODO: implement.
  throw new Error("Not implemented: useCountdown");
}
