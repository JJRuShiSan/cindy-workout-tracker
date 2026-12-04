"use client";

import type { RefObject } from "react";

export type CameraState = "idle" | "requesting" | "ready" | "denied" | "unavailable";

/** getUserMedia → <video>. Only call this from the setup / live screens. */
export function useCamera(_videoRef: RefObject<HTMLVideoElement | null>): {
  state: CameraState;
  start: () => Promise<void>;
  stop: () => void;
} {
  // TODO: implement.
  throw new Error("Not implemented: useCamera");
}
