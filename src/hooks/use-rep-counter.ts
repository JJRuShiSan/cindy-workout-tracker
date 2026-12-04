"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import type { Movement } from "@/lib/cindy";
import type { Landmark } from "@/lib/pose/geometry";
import {
  createRepCounter,
  type RepCounter,
  type RepCounterEvent,
  type RepCounterSnapshot,
} from "@/lib/pose/rep-counter";

/**
 * Wraps the pure rep counter (src/lib/pose/rep-counter.ts). The counter lives
 * in a ref, so feeding it 30 frames a second never re-renders React.
 * A new counter is created whenever the movement changes.
 */
export function useRepCounter(movement: Movement, onEvent: (event: RepCounterEvent) => void) {
  // Per-frame state lives in a ref (CLAUDE.md "State"): never read during render.
  const counterRef = useRef<RepCounter | null>(null);
  const onEventRef = useRef(onEvent);
  useLayoutEffect(() => {
    onEventRef.current = onEvent;
  });

  // A fresh counter per movement. Layout effect, so it is in place before the
  // frame loop (started from a passive effect) pushes the first frame.
  useLayoutEffect(() => {
    const counter = createRepCounter(movement);
    counterRef.current = counter;
    return () => counter.reset();
  }, [movement]);

  const pushFrame = useCallback(
    (landmarks: Landmark[] | null, timestampMs: number, aspectRatio: number): RepCounterSnapshot => {
      // Safety net: the layout effect above normally sets the counter before any frame.
      const counter = (counterRef.current ??= createRepCounter(movement));
      for (const event of counter.push(landmarks, timestampMs, aspectRatio)) onEventRef.current(event);
      return counter.snapshot();
    },
    [movement],
  );

  const reset = useCallback(() => counterRef.current?.reset(), []);

  return { pushFrame, reset };
}
