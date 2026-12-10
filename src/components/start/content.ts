import { ROUND, type Movement } from "@/lib/cindy";

/** The design's words for each move on the start screen. */
const MOVE_WORD: Record<Movement, string> = { pull_up: "pull ups", push_up: "push ups", squat: "squats" };

export const START = {
  title: "Cindy Workout",
  moves: ROUND.map((step) => ({ key: step.movement, text: `${step.reps} ${MOVE_WORD[step.movement]}` })),
} as const;
