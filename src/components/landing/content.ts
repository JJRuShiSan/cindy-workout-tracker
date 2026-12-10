/**
 * Landing page copy (docs/design/landing-*.png). The round comes from
 * src/lib/cindy.ts so the numbers can't drift.
 */
import { ROUND, type Movement } from "@/lib/cindy";

/** The design's spelling of each move. */
const MOVE_WORD: Record<Movement, string> = { pull_up: "pullups", push_up: "pushups", squat: "squats" };

export const HERO = {
  // Shown in capitals by CSS (screen readers read the words, not letters).
  lines: ["Get up", "Move", "Do Cindy"],
  text: "Start tracking your Cindy journey and your progress now for a stronger you with CindyScore!",
} as const;

export const JUST_DO = {
  lead: "Just do",
  moves: ROUND.map((step) => `${step.reps} ${MOVE_WORD[step.movement]}`),
  before: "and ",
  brand: "CindyScore",
  after: " will track your movement via camera feed and log it in for your progress",
} as const;

export const GET_STARTED = { text: "Start tracking now!", cta: "Get started" } as const;

export const FOOTER = {
  copyright: "© 2026 CindyScore. All rights reserved.",
} as const;
