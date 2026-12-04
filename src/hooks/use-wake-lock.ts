"use client";

import { useEffect } from "react";

/** Keeps the screen awake while `enabled` (Screen Wake Lock API, best effort). */
export function useWakeLock(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        if (cancelled) await sentinel.release();
        else lock = sentinel;
      } catch {
        // Denied (e.g. battery saver). Nothing else to do.
      }
    };
    // The browser drops the lock when the tab is hidden; take it again on return.
    const onVisible = () => document.visibilityState === "visible" && void acquire();

    void acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, [enabled]);
}
