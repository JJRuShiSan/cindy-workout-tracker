import { describe, expect, it } from "vitest";
import { toScore } from "./cindy";
import { bestFromList, bestIdsFrom, groupByMonth, historyItems } from "./history";
import type { WorkoutDto, WorkoutScaling, WorkoutStatus } from "@/types/api";

function workout(id: string, date: string, scaling: WorkoutScaling, totalReps: number, status: WorkoutStatus = "completed"): WorkoutDto {
  return {
    id,
    status,
    scaling,
    notes: null,
    timeCapSeconds: 1200,
    startedAt: `${date}T18:00:00.000Z`,
    endedAt: `${date}T18:20:00.000Z`,
    totalReps,
    score: toScore(totalReps),
    createdAt: `${date}T17:58:00.000Z`,
  };
}

// Newest first, as the API returns them.
const list = [
  workout("open", "2026-12-06", "rx", 40, "in_progress"),
  workout("w5", "2026-12-04", "rx", 432),
  workout("w4", "2026-11-28", "rx", 453),
  workout("w3", "2026-11-25", "rx", 190, "abandoned"),
  workout("w2", "2026-11-21", "scaled", 530),
  workout("w1", "2026-10-18", "rx", 378),
];

describe("historyItems", () => {
  const best = bestFromList(list);

  it("leaves out open workouts and marks best, change, first and abandoned", () => {
    const items = historyItems(list, best, true);
    expect(items.map((i) => [i.workout.id, i.progress])).toEqual([
      ["w5", { kind: "change", reps: 432 - 453 }],
      ["w4", { kind: "best" }],
      ["w3", { kind: "abandoned" }],
      ["w2", { kind: "best" }],
      ["w1", { kind: "first" }],
    ]);
  });

  it("compares only with completed workouts at the same level", () => {
    const items = historyItems([workout("b", "2026-12-02", "rx", 400), workout("x", "2026-12-01", "scaled", 999), workout("a", "2026-11-30", "rx", 380)], { rx: null, scaled: null }, true);
    expect(items[0]!.progress).toEqual({ kind: "change", reps: 20 });
  });

  it("calls a tie with the last one 'same', not more or fewer", () => {
    const items = historyItems([workout("b", "2026-12-02", "rx", 400), workout("a", "2026-11-30", "rx", 400)], { rx: "a", scaled: null }, true);
    expect(items[0]!.progress).toEqual({ kind: "same" });
  });

  it("doesn't call the oldest one 'first' when the list was cut", () => {
    const items = historyItems(list, { rx: "w4", scaled: null }, false);
    expect(items.at(-1)!.progress).toEqual({ kind: "unknown" });
    expect(items.find((i) => i.workout.id === "w2")!.progress).toEqual({ kind: "unknown" });
  });
});

describe("best ids", () => {
  it("lets the earliest of equal scores keep the best", () => {
    expect(bestFromList([workout("new", "2026-12-02", "rx", 400), workout("old", "2026-12-01", "rx", 400)]).rx).toBe("old");
  });

  it("prefers the server's stats when loaded", () => {
    const prs = { rx: { workoutId: "w1", totalReps: 378, score: toScore(378), startedAt: "" }, scaled: null };
    expect(bestIdsFrom(prs, list, false)).toEqual({ rx: "w1", scaled: null });
    expect(bestIdsFrom(undefined, list, true)).toEqual({ rx: "w4", scaled: "w2" });
  });

  it("marks no best from a cut list (the real best may be older)", () => {
    expect(bestIdsFrom(undefined, list, false)).toEqual({ rx: null, scaled: null });
  });
});

describe("groupByMonth", () => {
  it("groups newest-first items by month, in order", () => {
    const groups = groupByMonth(historyItems(list, bestFromList(list), true), "en-GB");
    expect(groups.map((g) => [g.key, g.label, g.items.length])).toEqual([
      ["2026-12", "December 2026", 1], // the open workout isn't listed
      ["2026-11", "November 2026", 3],
      ["2026-10", "October 2026", 1],
    ]);
  });
});
