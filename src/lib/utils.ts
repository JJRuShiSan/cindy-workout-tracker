import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge that knows the design system's type scale. Without this it
 * reads `text-h1` as a colour and drops `text-accent` (or the reverse) when
 * both are passed.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display", "h1", "h2", "body", "caption", "hero", "hero-sm"] }],
    },
  },
});

/** Merge Tailwind class names. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** 75.2 → "1:16", 1200 → "20:00". Rounds up so 0:00 only shows when time is truly up. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
}
