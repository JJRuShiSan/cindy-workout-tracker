"use client";

import { create } from "zustand";
import type { FramingStatus } from "@/lib/pose/framing";

/** UI-only state for the start and live screens. Never API data. */
interface LiveWorkoutState {
  cameraOn: boolean;
  /** Tones during the workout. Always on for now (no switch in the design); kept as state so a switch can come back. */
  soundOn: boolean;
  framing: FramingStatus | null;
  lastNoRepReason: string | null;
  setCameraOn: (value: boolean) => void;
  setFraming: (value: FramingStatus | null) => void;
  setLastNoRepReason: (value: string | null) => void;
}

// Not persisted any more: an old "sound off" saved on the phone would leave no way to turn it back on.
export const useLiveWorkoutStore = create<LiveWorkoutState>()((set) => ({
  cameraOn: false,
  soundOn: true,
  framing: null,
  lastNoRepReason: null,
  setCameraOn: (cameraOn) => set({ cameraOn }),
  setFraming: (framing) => set({ framing }),
  setLastNoRepReason: (lastNoRepReason) => set({ lastNoRepReason }),
}));
