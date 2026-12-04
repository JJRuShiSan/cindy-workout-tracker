"use client";

import { useCallback, useEffect, useRef } from "react";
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
  const counterRef = useRef<RepCounter | null>(null);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  if (counterRef.current === null || counterRef.current.snapshot().movement !== movement) {
    counterRef.current = createRepCounter(movement);
  }

  useEffect(() => () => counterRef.current?.reset(), []);

  const pushFrame = useCallback(
    (landmarks: Landmark[] | null, timestampMs: number, aspectRatio: number): RepCounterSnapshot => {
      const counter = counterRef.current!;
      for (const event of counter.push(landmarks, timestampMs, aspectRatio)) onEventRef.current(event);
      return counter.snapshot();
    },
    [],
  );

  const reset = useCallback(() => counterRef.current?.reset(), []);

  return { pushFrame, reset };
}
