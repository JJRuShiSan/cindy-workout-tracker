import { describe, expect, it } from "vitest";
import { formatScore, nextMovement, ROUND_REPS, toScore } from "./cindy";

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

  it.todo("roundSplits: ignores voided reps, one split per completed round");
});
