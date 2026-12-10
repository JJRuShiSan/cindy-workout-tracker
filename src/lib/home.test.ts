import { describe, expect, it } from "vitest";
import { ROUND_REPS } from "@/lib/cindy";
import type { PersonalRecordDto, WorkoutDto } from "@/types/api";
import { isPastCap, nextRoundProgress, overallBest, repsRemainingText, roundsText, scoreWords } from "./home";

const pr = (workoutId: string, totalReps: number): PersonalRecordDto => ({
  workoutId,
  totalReps,
  score: { rounds: Math.floor(totalReps / ROUND_REPS), extraReps: totalReps % ROUND_REPS },
  startedAt: "2026-12-06T00:50:00Z",
});

describe("overallBest", () => {
  it("is null with no scores", () => expect(overallBest({ rx: null, scaled: null })).toBeNull());
  it("takes the only one there is", () => {
    expect(overallBest({ rx: pr("a", 10), scaled: null })?.workoutId).toBe("a");
    expect(overallBest({ rx: null, scaled: pr("b", 10) })?.workoutId).toBe("b");
  });
  it("takes the higher, Standard on a tie", () => {
    expect(overallBest({ rx: pr("a", 10), scaled: pr("b", 11) })?.workoutId).toBe("b");
    expect(overallBest({ rx: pr("a", 11), scaled: pr("b", 11) })?.workoutId).toBe("a");
  });
});

describe("round progress", () => {
  it("is the share of the unfinished round", () => {
    expect(nextRoundProgress(0)).toBe(0);
    expect(nextRoundProgress(9 * ROUND_REPS + 15)).toBe(15 / ROUND_REPS);
  });
  it("counts the reps left to finish the round", () => {
    expect(repsRemainingText(9 * ROUND_REPS + ROUND_REPS - 2)).toBe("only 2 reps remaining");
    expect(repsRemainingText(ROUND_REPS - 1)).toBe("only 1 rep remaining");
    expect(repsRemainingText(2 * ROUND_REPS)).toBe("full set reached");
    expect(repsRemainingText(0)).toBe(`only ${ROUND_REPS} reps remaining`);
  });
  it("names the rounds", () => {
    expect(roundsText(ROUND_REPS + 3)).toBe("1 round");
    expect(roundsText(9 * ROUND_REPS)).toBe("9 rounds");
    expect(roundsText(0)).toBe("0 rounds");
  });
});

describe("scoreWords", () => {
  it("says rounds and reps", () => {
    expect(scoreWords(9 * ROUND_REPS + 25)).toBe("9 rounds and 25 reps");
    expect(scoreWords(ROUND_REPS + 1)).toBe("1 round and 1 rep");
  });
});

describe("isPastCap", () => {
  const w = (startedAt: string | null): Pick<WorkoutDto, "startedAt" | "timeCapSeconds"> => ({ startedAt, timeCapSeconds: 60 });
  const start = Date.parse("2026-12-06T00:00:00Z");
  it("is false before the cap and when not started", () => {
    expect(isPastCap(w("2026-12-06T00:00:00Z"), start + 59_000)).toBe(false);
    expect(isPastCap(w(null), start + 1e9)).toBe(false);
  });
  it("is true once the cap has passed", () => expect(isPastCap(w("2026-12-06T00:00:00Z"), start + 60_000)).toBe(true));
});
