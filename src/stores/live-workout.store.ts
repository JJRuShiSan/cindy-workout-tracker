"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** UI-only state for the live screen. Never API data. */
interface LiveWorkoutState {
  wakeLockEnabled: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  confirmDialog: "finish" | "abandon" | null;
  setWakeLockEnabled: (value: boolean) => void;
  setSoundEnabled: (value: boolean) => void;
  setHapticsEnabled: (value: boolean) => void;
  openConfirm: (dialog: "finish" | "abandon") => void;
  closeConfirm: () => void;
}

export const useLiveWorkoutStore = create<LiveWorkoutState>()(
  persist(
    (set) => ({
      wakeLockEnabled: true,
      soundEnabled: true,
      hapticsEnabled: true,
      confirmDialog: null,
      setWakeLockEnabled: (wakeLockEnabled) => set({ wakeLockEnabled }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setHapticsEnabled: (hapticsEnabled) => set({ hapticsEnabled }),
      openConfirm: (confirmDialog) => set({ confirmDialog }),
      closeConfirm: () => set({ confirmDialog: null }),
    }),
    {
      name: "cindy-live-prefs",
      storage: createJSONStorage(() => localStorage),
      // Persist preferences only, not transient dialog state.
      partialize: ({ wakeLockEnabled, soundEnabled, hapticsEnabled }) => ({
        wakeLockEnabled,
        soundEnabled,
        hapticsEnabled,
      }),
    },
  ),
);
