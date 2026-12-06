import { describe, expect, it } from "vitest";
import { formatScore, nextMovement, repMilestone, ROUND, ROUND_REPS, roundSplits, toScore } from "./cindy";

describe("cindy math", () => {
  it("has 30 reps per round", () => {
    expect(ROUND_REPS).toBe(30);
  });

  it.each([
    [0, "pull_up", 0],
    [4, "pull_up", 4],
    [5, "push_up", 0],
    [14, "push_up", 9],
    [15, "squat", 0],
    [29, "squat", 14],
    [30, "pull_up", 0],
  ] as const)("nextMovement(%i) → %s, %i into the set", (total, movement, into) => {
    const next = nextMovement(total);
    expect(next.movement).toBe(movement);
    expect(next.repsIntoSet).toBe(into);
  });

  it("counts rounds from 1", () => {
    expect(nextMovement(0).round).toBe(1);
    expect(nextMovement(35).round).toBe(2);
  });

  it("scores 432 reps as 14+12", () => {
    expect(toScore(432)).toEqual({ rounds: 14, extraReps: 12 });
    expect(formatScore(432)).toBe("14+12");
  });

  it("rejects negative or fractional totals", () => {
    expect(() => toScore(-1)).toThrow();
    expect(() => nextMovement(1.5)).toThrow();
  });

});

describe("roundSplits", () => {
  const start = "2026-12-05T18:00:00.000Z";
  /** `count` reps, one every `gap` seconds from the start. */
  const reps = (count: number, gap: number) =>
    Array.from({ length: count }, (_, i) => ({ performedAt: new Date(Date.parse(start) + (i + 1) * gap * 1000).toISOString() }));

  it("has one split per completed round, timed from the end of the one before", () => {
    // 2 s per rep: each round takes 60 s.
    expect(roundSplits(reps(ROUND_REPS * 2 + 7, 2), start)).toEqual([60, 60]);
  });

  it("has none before the first round is done", () => {
    expect(roundSplits(reps(ROUND_REPS - 1, 2), start)).toEqual([]);
    expect(roundSplits([], start)).toEqual([]);
  });

  it("ignores voided reps", () => {
    const list = reps(ROUND_REPS + 1, 2).map((rep, i) => (i === 3 ? { ...rep, voidedAt: rep.performedAt } : rep));
    // The void moves the end of round 1 to the rep after it.
    expect(roundSplits(list, start)).toEqual([62]);
  });
});

describe("repMilestone", () => {
  const pullUps = ROUND[0]!.reps;
  const pushUps = ROUND[1]!.reps;

  it("marks the last rep of each set and of the round", () => {
    expect(repMilestone(0)).toBeNull();
    expect(repMilestone(1)).toBeNull();
    expect(repMilestone(pullUps)).toBe("set");
    expect(repMilestone(pullUps + pushUps)).toBe("set");
    expect(repMilestone(ROUND_REPS)).toBe("round");
    expect(repMilestone(ROUND_REPS + pullUps)).toBe("set");
    expect(repMilestone(ROUND_REPS * 3)).toBe("round");
  });

  it("is quiet mid-set", () => {
    expect(repMilestone(pullUps + 1)).toBeNull();
    expect(repMilestone(ROUND_REPS - 1)).toBeNull();
  });
});
