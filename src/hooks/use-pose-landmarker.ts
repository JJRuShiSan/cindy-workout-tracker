"use client";

import type { RefObject } from "react";
import type { Landmark } from "@/lib/pose/geometry";

/**
 * Loads MediaPipe Pose Landmarker from /models and runs it on every video frame.
 * Landmarks live in a ref (not state) to avoid 30 re-renders a second.
 */
export function usePoseLandmarker(
  _videoRef: RefObject<HTMLVideoElement | null>,
  _onFrame: (landmarks: Landmark[] | null, timestampMs: number) => void,
): { ready: boolean; error: string | null } {
  // TODO: implement with @mediapipe/tasks-vision.
  throw new Error("Not implemented: usePoseLandmarker");
}
