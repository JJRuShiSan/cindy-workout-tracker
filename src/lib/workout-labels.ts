import type { Movement } from "@/lib/cindy";
import type { WorkoutScaling } from "@/types/api";

/** The design's name for each move (live screen, summary). */
export const MOVE_NAME: Record<Movement, string> = { pull_up: "Pull Ups", push_up: "Push Ups", squat: "Squats" };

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
