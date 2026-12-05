"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { FramingStatus } from "@/lib/pose/framing";

/** UI-only state for the start and live screens. Never API data. */
interface LiveWorkoutState {
  cameraOn: boolean;
  /** Remembered on this phone. */
  soundOn: boolean;
  framing: FramingStatus | null;
  lastNoRepReason: string | null;
  setCameraOn: (value: boolean) => void;
  setSoundOn: (value: boolean) => void;
  setFraming: (value: FramingStatus | null) => void;
  setLastNoRepReason: (value: string | null) => void;
}

export const useLiveWorkoutStore = create<LiveWorkoutState>()(
  persist(
    (set) => ({
      cameraOn: false,
      soundOn: true,
      framing: null,
      lastNoRepReason: null,
      setCameraOn: (cameraOn) => set({ cameraOn }),
      setSoundOn: (soundOn) => set({ soundOn }),
      setFraming: (framing) => set({ framing }),
      setLastNoRepReason: (lastNoRepReason) => set({ lastNoRepReason }),
    }),
    {
      name: "cindy-live",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ soundOn: s.soundOn }),
    },
  ),
);
