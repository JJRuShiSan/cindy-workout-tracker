"use client";

import { create } from "zustand";
import type { FramingStatus } from "@/lib/pose/framing";

/** UI-only state for setup + live screens. Never API data. */
interface LiveWorkoutState {
  cameraOn: boolean;
  soundOn: boolean;
  framing: FramingStatus | null;
  lastNoRepReason: string | null;
  setCameraOn: (value: boolean) => void;
  setSoundOn: (value: boolean) => void;
  setFraming: (value: FramingStatus | null) => void;
  setLastNoRepReason: (value: string | null) => void;
}

export const useLiveWorkoutStore = create<LiveWorkoutState>()((set) => ({
  cameraOn: false,
  soundOn: true,
  framing: null,
  lastNoRepReason: null,
  setCameraOn: (cameraOn) => set({ cameraOn }),
  setSoundOn: (soundOn) => set({ soundOn }),
  setFraming: (framing) => set({ framing }),
  setLastNoRepReason: (lastNoRepReason) => set({ lastNoRepReason }),
}));
