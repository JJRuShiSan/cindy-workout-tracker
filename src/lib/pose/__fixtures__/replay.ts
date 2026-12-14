/** Replays a landmark Recording through the rep counter, as the camera would have fed it. */
import type { Landmark } from "../geometry";
import type { Recording } from "../recording";
import { createRepCounter, type RepCounterEvent } from "../rep-counter";

/** Aspect ratio assumed when a recording doesn't say (a portrait phone camera frame). */
export const REPLAY_ASPECT_RATIO = 9 / 16;

export interface ReplayResult {
  events: RepCounterEvent[];
  reps: number;
  noReps: number;
}

export function replay(recording: Recording): ReplayResult {
  const aspectRatio = recording.aspectRatio ?? REPLAY_ASPECT_RATIO;
  const counter = createRepCounter(recording.movement);
  const events: RepCounterEvent[] = [];
  for (const frame of recording.frames) {
    const landmarks: Landmark[] | null = frame.landmarks.length > 0 ? frame.landmarks : null;
    events.push(...counter.push(landmarks, frame.t, aspectRatio));
  }
  return {
    events,
    reps: events.filter((e) => e.type === "RepDetected").length,
    noReps: events.filter((e) => e.type === "NoRep").length,
  };
}
