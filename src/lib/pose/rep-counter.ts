/**
 * up ⇄ down state machine per movement. Landmarks in, rep events out.
 * Pure: no React, no I/O, no timers. The caller passes the frame timestamp.
 */
import type { Movement } from "@/lib/cindy";
import type { Landmark } from "./geometry";

export type RepCounterEvent =
  | { type: "RepDetected"; movement: Movement; performedAt: number; confidence: number }
  | { type: "NoRep"; movement: Movement; reason: string; at: number };

export interface RepCounter {
  /** Feed one frame. Returns the events that frame produced (usually none). */
  push(landmarks: readonly Landmark[], timestampMs: number): RepCounterEvent[];
  /** Switch to the next movement (called on auto-advance). Resets state. */
  setMovement(movement: Movement): void;
  reset(): void;
}

export function createRepCounter(_movement: Movement): RepCounter {
  // TODO: implement (see README "Rep Detection" + src/lib/pose/movements.ts).
  throw new Error("Not implemented: createRepCounter");
}
