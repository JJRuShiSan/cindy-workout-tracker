"use client";

import { useEffect, useState } from "react";

/**
 * Derived countdown: startedAt + timeCapSeconds − now. Never stored or
 * decremented in state, so a re-render or refresh can't drift it.
 */
export function useCountdown(startedAtMs: number | null, timeCapSeconds: number) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (startedAtMs === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [startedAtMs]);

  const secondsLeft =
    startedAtMs === null
      ? timeCapSeconds
      : // Clamped: `now` is stale until the first tick after starting.
        Math.min(timeCapSeconds, Math.max(0, timeCapSeconds - (now - startedAtMs) / 1000));

  return { secondsLeft, isOver: startedAtMs !== null && secondsLeft <= 0 };
}
