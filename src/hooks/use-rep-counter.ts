"use client";

import type { Movement } from "@/lib/cindy";
import type { Landmark } from "@/lib/pose/geometry";
import type { RepCounterEvent } from "@/lib/pose/rep-counter";

/** Wraps the pure rep counter (src/lib/pose/rep-counter.ts), state kept in a ref. */
export function useRepCounter(
  _movement: Movement,
  _onEvent: (event: RepCounterEvent) => void,
): { pushFrame: (landmarks: Landmark[] | null, timestampMs: number) => void } {
  // TODO: implement.
  throw new Error("Not implemented: useRepCounter");
}
