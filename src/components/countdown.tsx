import { WARNING_SECONDS } from "@/lib/cindy";

export type CountdownPhase = "running" | "minute" | "final" | "over";

/** Where the clock is, for the warning tones (1 minute left, the last 10 seconds, 0:00). */
export function countdownPhase(secondsLeft: number, started: boolean): CountdownPhase {
  if (started && secondsLeft <= 0) return "over";
  if (started && secondsLeft <= WARNING_SECONDS.final) return "final";
  if (started && secondsLeft <= WARNING_SECONDS.oneMinute) return "minute";
  return "running";
}
