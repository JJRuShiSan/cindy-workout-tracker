import { describe, expect, it } from "vitest";
import type { PersonalRecordDto, TrendPointDto, WorkoutDto, WorkoutStatus } from "@/types/api";
import { compareToBest, findOpenWorkout } from "./dashboard";

const workout = (id: string, status: WorkoutStatus): WorkoutDto => ({
  id,
  status,
  scaling: "rx",
  notes: null,
  timeCapSeconds: 1200,
  startedAt: null,
  endedAt: null,
  totalReps: 0,
  score: { rounds: 0, extraReps: 0 },
  createdAt: "2026-12-05T10:00:00Z",
});

const point = (workoutId: string, totalReps: number): TrendPointDto => ({
  workoutId,
  scaling: "rx",
  totalReps,
  startedAt: "2026-12-03T18:00:00Z",
});

const best = (workoutId: string, totalReps: number): PersonalRecordDto => ({
  workoutId,
  totalReps,
  score: { rounds: 0, extraReps: 0 },
  startedAt: "2026-11-22T18:00:00Z",
});

describe("findOpenWorkout", () => {
  it("returns the newest workout that is running or being set up", () => {
    const list = [workout("a", "completed"), workout("b", "in_progress"), workout("c", "setup")];
    expect(findOpenWorkout(list)?.id).toBe("b");
  });

  it("counts a workout still in setup as open", () => {
    expect(findOpenWorkout([workout("a", "abandoned"), workout("b", "setup")])?.id).toBe("b");
  });

  it("returns null when every workout is finished", () => {
    expect(findOpenWorkout([workout("a", "completed"), workout("b", "abandoned")])).toBeNull();
    expect(findOpenWorkout([])).toBeNull();
  });
});

describe("compareToBest", () => {
  it("is a new best when the last workout holds the record", () => {
    expect(compareToBest(point("w1", 400), best("w1", 400))).toEqual({ kind: "new_best" });
  });

  it("is a new best when there is no record yet", () => {
    expect(compareToBest(point("w1", 400), null)).toEqual({ kind: "new_best" });
  });

  it("is equal when it ties an earlier best", () => {
    expect(compareToBest(point("w2", 400), best("w1", 400))).toEqual({ kind: "equal" });
  });

  it("gives the share of the best, rounded down, and the gap in reps", () => {
    expect(compareToBest(point("w2", 410), best("w1", 454))).toEqual({ kind: "below", percent: 90, repsShort: 44 });
  });

  it("never shows 100% for a score below the best", () => {
    expect(compareToBest(point("w2", 453), best("w1", 454))).toEqual({ kind: "below", percent: 99, repsShort: 1 });
  });
});
