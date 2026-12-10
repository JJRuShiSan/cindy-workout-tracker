import { describe, expect, it } from "vitest";
import { ROUND, ROUND_REPS, TIME_CAP_SECONDS } from "./cindy";
import { fastestAndSlowest, roundTimes, summarizeWorkout } from "./workout-summary";
import type { RepEventDto } from "@/types/api";

const START = "2026-12-05T18:00:00.000Z";
const at = (seconds: number) => new Date(Date.parse(START) + seconds * 1000).toISOString();

/** `count` reps in Cindy order, one every `gap` seconds; every 7th by hand. */
function reps(count: number, gap = 2): Pick<RepEventDto, "movement" | "source" | "performedAt" | "voidedAt">[] {
  const order = ROUND.flatMap((step) => Array.from({ length: step.reps }, () => step.movement));
  return Array.from({ length: count }, (_, i) => ({
    movement: order[i % ROUND_REPS]!,
    source: i % 7 === 6 ? "manual" : "camera",
    performedAt: at((i + 1) * gap),
    voidedAt: null,
  }));
}

describe("summarizeWorkout", () => {
  it("counts reps per movement and source, leaving removed ones out", () => {
    const list = [...reps(ROUND_REPS + 7), { ...reps(1)[0]!, performedAt: at(100), voidedAt: at(101) }];
    const s = summarizeWorkout({ reps: list, startedAt: START, endedAt: at(TIME_CAP_SECONDS), timeCapSeconds: TIME_CAP_SECONDS });
    const [pull, push, squat] = ROUND;
    expect(s.byMovement).toEqual({ pull_up: pull!.reps + 5, push_up: push!.reps + 2, squat: squat!.reps });
    expect(s.bySource.camera + s.bySource.manual).toBe(ROUND_REPS + 7);
    expect(s.bySource.manual).toBe(5);
    expect(s.removed).toBe(1);
  });

  it("times the rounds and the unfinished one up to the end", () => {
    const s = summarizeWorkout({ reps: reps(ROUND_REPS * 2 + 3), startedAt: START, endedAt: at(TIME_CAP_SECONDS), timeCapSeconds: TIME_CAP_SECONDS });
    expect(s.splits).toEqual([60, 60]);
    expect(s.partial).toEqual({ round: 3, reps: 3, seconds: TIME_CAP_SECONDS - 120 });
    expect(s.durationSeconds).toBe(TIME_CAP_SECONDS);
    expect(s.finishedEarly).toBe(false);
  });

  it("caps the time at the limit and spots an early finish", () => {
    const late = summarizeWorkout({ reps: [], startedAt: START, endedAt: at(TIME_CAP_SECONDS + 4), timeCapSeconds: TIME_CAP_SECONDS });
    expect(late.durationSeconds).toBe(TIME_CAP_SECONDS);
    const early = summarizeWorkout({ reps: reps(ROUND_REPS), startedAt: START, endedAt: at(600), timeCapSeconds: TIME_CAP_SECONDS });
    expect(early.durationSeconds).toBe(600);
    expect(early.finishedEarly).toBe(true);
    expect(early.partial).toBeNull();
  });

  it("has no time or unfinished round until the workout has ended", () => {
    const s = summarizeWorkout({ reps: reps(5), startedAt: START, endedAt: null, timeCapSeconds: TIME_CAP_SECONDS });
    expect(s.durationSeconds).toBeNull();
    expect(s.partial).toBeNull();
    expect(s.finishedEarly).toBe(false);
  });
});

describe("fastestAndSlowest", () => {
  it("finds the first fastest and slowest round", () => {
    expect(fastestAndSlowest([80, 72, 91, 72, 91])).toEqual({ fastest: 1, slowest: 2 });
  });

  it("is null with fewer than two rounds or equal times", () => {
    expect(fastestAndSlowest([80])).toBeNull();
    expect(fastestAndSlowest([80, 80])).toBeNull();
  });
});

describe("roundTimes", () => {
  it("is null before a round is finished", () => expect(roundTimes([])).toBeNull());
  it("averages and names the fastest and slowest rounds", () => {
    expect(roundTimes([90, 88, 205])).toEqual({
      average: 383 / 3,
      fastest: { round: 2, seconds: 88 },
      slowest: { round: 3, seconds: 205 },
    });
  });
  it("has no fastest or slowest with one round or equal rounds", () => {
    expect(roundTimes([100])).toEqual({ average: 100, fastest: null, slowest: null });
    expect(roundTimes([100, 100])).toEqual({ average: 100, fastest: null, slowest: null });
  });
});
