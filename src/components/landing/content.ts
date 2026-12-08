/**
 * Landing page copy. Numbers about the workout come from src/lib/cindy.ts.
 */
import { ROUND, ROUND_REPS, TIME_CAP_SECONDS, toScore } from "@/lib/cindy";
import { PUSH_UP } from "@/lib/pose/movements";

export const HERO = {
  headline: "Your phone counts your Cindy.",
  // Non-breaking hyphens (‑) so "Pull-ups" never splits across lines.
  subline: "Prop it up, press start, do the work. Pull\u2011ups, push\u2011ups and squats are counted on your phone.",
} as const;

/** Total reps for the example score 14+12. */
const EXAMPLE_TOTAL_REPS = 14 * ROUND_REPS + 12;
const example = toScore(EXAMPLE_TOTAL_REPS);

export const WHAT_IS_CINDY = {
  format: { label: "Format", value: `${TIME_CAP_SECONDS / 60} minutes`, detail: "As many rounds as you can" },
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
 * "How it works" carousel. Placeholder wording and screenshots: swap the
 * images in public/landing/ (any portrait phone screenshot fits; it's shown
 * from the top). `callout` rings part of the screenshot, in % of the image,
 * so move it by hand when that screenshot changes.
 */
export interface Slide {
  src: string;
  title: string;
  text: string;
  /** What the screenshot shows, for screen readers. */
  alt: string;
  callout?: { label: string; left: number; top: number; width: number; height: number };
}

export const SLIDES = [
  {
    src: "/landing/start.webp",
    title: "Set up your camera",
    text: "Prop up your phone, get into position, then start your workout.",
    alt: "The start screen: a 20:00 clock, camera set-up tips and a Turn on camera button.",
  },
  {
    src: "/landing/live.webp",
    title: "It counts your reps",
    text: "Every rep done right is counted. Finish all the reps of one move to go on to the next.",
    alt: "The workout screen: the clock, a score of 0+9, the camera view and 4 of 10 push-ups.",
    callout: { label: "Your score", left: 80.5, top: 9.5, width: 18.5, height: 7.5 },
  },
  {
    src: "/landing/practice.webp",
    title: "Practice one move",
    text: "Try pull-ups, push-ups or squats on their own and see how many you can do.",
    alt: "Practice mode for push-ups: a count of 2, no clock, and +1 and −1 buttons.",
  },
  {
    src: "/landing/summary.webp",
    title: "See your summary",
    text: "After each workout: your total reps, your time and how fast each round went.",
    alt: "The summary screen: 271 total reps split by move, a 20:00 time and a chart of round times.",
  },
  {
    src: "/landing/history.webp",
    title: "Watch your progress",
    text: "Every Cindy is saved, so you can see how far you’ve come since day 1.",
    alt: "The history screen: a progress chart up to a best score of 9+1 and a list of past workouts.",
  },
] as const satisfies readonly Slide[];

/** The hero's phone shows the live screen. */
export const HERO_SHOT = SLIDES[1];

/**
 * "What counts as a rep?" Plain-words versions of the checks in
 * src/lib/pose/movements.ts; reword these if the checks change.
 */
export const REP_RULES = [
  { move: "Pull-up", down: "Hang with straight arms", up: "Chin over the bar" },
  { move: "Push-up", down: `Bend your elbows to ${PUSH_UP.bottomElbowMax}°`, up: "Arms straight, body in a straight line" },
  { move: "Squat", down: "Hips below your knees", up: "Stand all the way up" },
] as const;

export const REP_FIX = {
  lead: "Missed one?",
  text: "Tap +1. Counted one too many? Tap −1.",
  note: "Half reps aren’t counted. You’ll hear a short tone, so you know to go again.",
} as const;

/** "What you need". `icon` picks the lucide icon in what-you-need.tsx. */
export const NEEDS = [
  { icon: "phone", title: "Any phone with a browser", text: "Nothing to install." },
  { icon: "distance", title: "A spot 2–3 m away", text: "Side-on to you, where it can see you and the bar." },
  { icon: "bar", title: "A pull-up bar", text: "And some floor space for push-ups and squats." },
] as const;

export const PRIVACY = {
  title: "Video never leaves your phone",
  text: "Your video will not be recorded or kept after a workout session. Only your rep count is saved.",
} as const;

export const GET_STARTED = { text: "Save every attempt and track your best score." } as const;

export const FOOTER = {
  copyright: "© 2026 CindyTracker. All rights reserved.",
  // disclaimer: "Not affiliated with CrossFit®.",
} as const;
