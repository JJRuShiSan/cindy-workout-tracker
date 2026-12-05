"use client";

import type { Movement } from "@/lib/cindy";
import { cn } from "@/lib/utils";

/** Cindy, or practice for one movement (no clock, not saved). */
export type StartMode = "cindy" | Movement;

export const START_MODES: readonly (readonly [StartMode, string])[] = [
  ["cindy", "Cindy"],
  ["pull_up", "Pull-ups"],
  ["push_up", "Push-ups"],
  ["squat", "Squats"],
];

/** Segmented tabs for the start screen's navbar. Locked while a workout is about to start. */
export function WorkoutTabs({
  mode,
  onChange,
  locked,
}: {
  mode: StartMode;
  onChange: (mode: StartMode) => void;
  locked: boolean;
}) {
  return (
    <div role="tablist" aria-label="Workout" className="flex h-11 min-w-0 items-center rounded-full bg-white/10">
      {START_MODES.map(([value, label]) => {
        const selected = mode === value;
        return (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={selected}
            disabled={locked && !selected}
            onClick={() => onChange(value)}
            className={cn(
              "h-11 shrink-0 whitespace-nowrap rounded-full px-1.5 text-[13px] min-[380px]:px-2 tracking-[-0.01em] transition-colors disabled:opacity-40",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night",
              selected ? "bg-surface font-bold text-ink-strong" : "font-medium text-night-muted active:bg-white/10",
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
