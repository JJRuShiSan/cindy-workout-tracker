/**
 * Landmark recordings for replay tests: what the camera saw, as numbers only.
 * Pure: no React, no browser. Landmarks only, never video or images.
 * File format: see __fixtures__/README.md. The Zod schema is in src/validators.
 */
import type { Movement } from "@/lib/cindy";
import type { Landmark } from "./geometry";

export type RecordingView = "front" | "side" | "angled";

export interface RecordedLandmark {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

/** One camera frame. `landmarks` is empty when no person was found (kept so replay keeps the gap). */
export interface RecordedFrame {
  /** Milliseconds since the first frame. */
  t: number;
  landmarks: RecordedLandmark[];
  /** MediaPipe world landmarks: 3D metres, origin at the hips. */
  worldLandmarks?: RecordedLandmark[];
}

export interface Recording {
  movement: Movement;
  /** Reps a person would count in this clip. */
  expectedReps: number;
  expectedNoReps: number;
  fps: number;
  /** Video width / height when recorded (angles depend on it). Replay assumes a portrait phone if missing. */
  aspectRatio?: number;
  /** Replay must match expectedReps exactly (default: ±1 for honest reps). */
  strict?: boolean;
  view?: RecordingView;
  note?: string;
  /** Replay is known to give `reps` here, not expectedReps; `reason` says why. */
  knownGap?: { reps: number; reason: string };
  frames: RecordedFrame[];
}

export interface RecordingMeta {
  movement: Movement;
  expectedReps: number;
  expectedNoReps?: number;
  view?: RecordingView;
  note?: string;
  strict?: boolean;
  aspectRatio?: number;
}

export interface Recorder {
  /** Adds a frame (null = no person). Ignored once the cap is reached. */
  push(landmarks: readonly Landmark[] | null, timestampMs: number, world?: readonly Landmark[] | null): void;
  readonly frameCount: number;
  /** Milliseconds from the first to the last frame accepted. */
  readonly durationMs: number;
  /** True once the cap stopped it accepting frames. */
  readonly full: boolean;
  toRecording(meta: RecordingMeta): Recording;
  reset(): void;
}

export const DEFAULT_MAX_RECORDING_MS = 60_000;

const round = (n: number, places: number) => {
  const f = 10 ** places;
  return Math.round(n * f) / f;
};

const toRecorded = (landmarks: readonly Landmark[]): RecordedLandmark[] =>
  landmarks.map((l) => ({ x: round(l.x, 3), y: round(l.y, 3), z: round(l.z, 3), visibility: round(l.visibility ?? 0, 2) }));

export function createRecorder({ maxMs = DEFAULT_MAX_RECORDING_MS }: { maxMs?: number } = {}): Recorder {
  let frames: RecordedFrame[] = [];
  let startMs: number | null = null;
  let full = false;

  return {
    push(landmarks, timestampMs, world) {
      if (full) return;
      startMs ??= timestampMs;
      const t = timestampMs - startMs;
      if (t > maxMs) {
        full = true;
        return;
      }
      const frame: RecordedFrame = { t: round(t, 1), landmarks: landmarks ? toRecorded(landmarks) : [] };
      if (world) frame.worldLandmarks = toRecorded(world);
      frames.push(frame);
    },
    get frameCount() {
      return frames.length;
    },
    get durationMs() {
      return frames.length > 0 ? frames[frames.length - 1]!.t : 0;
    },
    get full() {
      return full;
    },
    toRecording({ movement, expectedReps, expectedNoReps = 0, view, note, strict, aspectRatio }) {
      const span = frames.length > 1 ? frames[frames.length - 1]!.t : 0;
      const fps = span > 0 ? Math.round(((frames.length - 1) * 1000) / span) : 0;
      return {
        movement,
        expectedReps,
        expectedNoReps,
        fps,
        ...(aspectRatio ? { aspectRatio: round(aspectRatio, 3) } : {}),
        ...(strict ? { strict } : {}),
        ...(view ? { view } : {}),
        ...(note ? { note } : {}),
        frames: [...frames],
      };
    },
    reset() {
      frames = [];
      startMs = null;
      full = false;
    },
  };
}
