/**
 * Landing page copy. Numbers about the workout come from src/lib/cindy.ts.
 */
import { ROUND, ROUND_REPS, TIME_CAP_SECONDS, toScore } from "@/lib/cindy";

export const HERO = {
  headline: "Your phone counts your Cindy.",
  // Non-breaking hyphens (‑) so "Pull-ups" never splits across lines.
  subline: "Prop it up, press start, do the work. Pull\u2011ups, push\u2011ups and squats are counted on your phone.",
} as const;

/** Total reps for the example score 14+12. */
const EXAMPLE_TOTAL_REPS = 14 * ROUND_REPS + 12;
const example = toScore(EXAMPLE_TOTAL_REPS);

export const WHAT_IS_CINDY = {
  format: { label: "Format", value: `${TIME_CAP_SECONDS / 60}-minute AMRAP`, detail: "As many rounds as possible" },
  round: {
    label: "One round",
    steps: ROUND.map((step) => `${step.reps} ${step.label.toLowerCase()}`),
    detail: `${ROUND_REPS} reps`,
  },
  score: {
    label: "Your score",
    value: "rounds + extra reps",
    exampleTotalReps: EXAMPLE_TOTAL_REPS,
    detail: `${example.rounds} rounds · ${example.extraReps} reps`,
  },
} as const;

/**
 * "How it works" steps. `emoji` is a stand-in until illustrations arrive;
 * swap it in StepTile (how-it-works.tsx).
 */
export const STEPS = [
  { emoji: "📱", title: "Set up your phone.", text: "Set it 2–3 m away, side-on." },
  { emoji: "👀", title: "Get in frame.", text: "The app checks it can see you and the bar." },
  { emoji: "✅", title: "Start and move.", text: "Every full rep counts. Half reps get a “no\u00a0rep”." },
] as const;

export const PRIVACY = { emoji: "🔒", text: "Video never leaves your phone. Only the rep count is saved." } as const;

export const GET_STARTED = { text: "Save every attempt and track your best score." } as const;

export const FOOTER = {
  copyright: "© 2026 CindyTracker. All rights reserved.",
  disclaimer: "Not affiliated with CrossFit®.",
} as const;
