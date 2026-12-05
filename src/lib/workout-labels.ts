import type { WorkoutScaling } from "@/types/api";

/**
 * Everyday words for workout terms. The API and database keep the CrossFit
 * names (`rx`, `scaled`, PR); screens show these instead, so nobody has to
 * know gym jargon. Use these everywhere a level is shown.
 */
export const LEVEL_LABEL: Record<WorkoutScaling, string> = {
  rx: "Standard",
  scaled: "Modified",
};

/** One line explaining each level, for the Start screen and empty states. */
export const LEVEL_HINT: Record<WorkoutScaling, string> = {
  rx: "Every move done as written.",
  scaled: "Easier versions, like knee push-ups.",
};
