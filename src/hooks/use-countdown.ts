"use client";

import { secondsRemaining, WARNING_THRESHOLDS } from "@/lib/cindy";
import { useNow } from "./use-now";

export type CountdownPhase = "running" | "warning" | "final" | "over";

interface CountdownInput {
  startedAt: string;
  timeCapSeconds: number;
  /** Server time from the last response, to correct for client clock skew. */
  serverNow?: string;
  /** When that response was received (TanStack Query's dataUpdatedAt). */
  receivedAt?: number;
}

/**
 * Derived countdown: started_at + time_cap_seconds − now.
 * Never stored, never decremented in state, so refreshes don't reset it.
 */
export function useCountdown({ startedAt, timeCapSeconds, serverNow, receivedAt }: CountdownInput) {
  const now = useNow();
  const skewMs = serverNow && receivedAt ? Date.parse(serverNow) - receivedAt : 0;
  const secondsLeft = secondsRemaining(startedAt, timeCapSeconds, now + skewMs);
  const [minuteWarning, finalWarning] = WARNING_THRESHOLDS;

  const phase: CountdownPhase =
    secondsLeft <= 0
      ? "over"
      : secondsLeft <= finalWarning
        ? "final"
        : secondsLeft <= minuteWarning
          ? "warning"
          : "running";

  return { secondsLeft, phase, isOver: phase === "over" };
}
