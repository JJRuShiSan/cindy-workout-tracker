import { describe, expect, it } from "vitest";
import type { RepEventDto } from "@/types/api";
import {
  addOptimisticRep,
  clockOffset,
  confirmReps,
  expectedMovement,
  isOptimistic,
  latestCountedRep,
  markVoided,
  applyPending,
  nextPerformedAt,
  removeRep,
  restoreRep,
  toLocalMs,
  type NewRep,
  type WorkoutDetail,
} from "./workout-cache";

const T0 = Date.parse("2026-12-05T10:00:00.000Z");
const iso = (ms: number) => new Date(ms).toISOString();

function detail(reps: RepEventDto[] = [], clockOffsetMs = 0): WorkoutDetail {
  const totalReps = reps.filter((r) => !r.voidedAt).length;
  return {
    id: "w1",
    status: "in_progress",
    scaling: "rx",
    notes: null,
    timeCapSeconds: 1200,
    startedAt: iso(T0),
    endedAt: null,
    totalReps,
    score: { rounds: 0, extraReps: totalReps },
    createdAt: iso(T0),
    reps,
    serverTime: iso(T0),
    clockOffsetMs,
  };
}

const newRep = (n: number, extra: Partial<NewRep> = {}): NewRep => ({
  clientEventId: `c${n}`,
  movement: "pull_up",
  source: "manual",
  confidence: null,
  performedAt: iso(T0 + n * 1000),
  ...extra,
});

const serverRep = (n: number, extra: Partial<RepEventDto> = {}): RepEventDto => ({
  ...newRep(n),
  id: `s${n}`,
  createdAt: iso(T0 + n * 1000),
  voidedAt: null,
  voidedReason: null,
  ...extra,
});

describe("clock offset", () => {
  it("compares the server time with the middle of the round trip", () => {
    // Sent at 0, answered at 200 ms: the server said T0 + 5100 at the midpoint (100 ms).
    expect(clockOffset(iso(T0 + 5100), T0, T0 + 200)).toBe(5000);
    expect(toLocalMs(iso(T0 + 5000), 5000)).toBe(T0);
  });
});

describe("optimistic reps", () => {
  it("adds +1 at once and marks the rep as not yet confirmed", () => {
    const d = addOptimisticRep(detail(), newRep(1));
    expect(d.totalReps).toBe(1);
    expect(d.score).toEqual({ rounds: 0, extraReps: 1 });
    expect(isOptimistic(d.reps[0]!)).toBe(true);
  });

  it("swaps in the server's copy when confirmed", () => {
    const d = confirmReps(addOptimisticRep(detail(), newRep(1)), [serverRep(1)]);
    expect(d.reps).toHaveLength(1);
    expect(d.reps[0]!.id).toBe("s1");
    expect(d.totalReps).toBe(1);
  });

  it("keeps an on-screen undo while the server copy arrives not yet voided", () => {
    let d = addOptimisticRep(detail(), newRep(1));
    d = markVoided(d, "c1", "manual_undo", iso(T0 + 2000));
    d = confirmReps(d, [serverRep(1)]);
    expect(d.totalReps).toBe(0);
    expect(d.reps[0]).toMatchObject({ id: "s1", voidedReason: "manual_undo" });
  });

  it("rolls back a refused rep", () => {
    const d = removeRep(addOptimisticRep(detail([serverRep(1)]), newRep(2)), "c2");
    expect(d.reps.map((r) => r.id)).toEqual(["s1"]);
    expect(d.totalReps).toBe(1);
  });
});

describe("voids", () => {
  it("marks a rep voided and restores it on failure", () => {
    const original = serverRep(2);
    const voided = markVoided(detail([serverRep(1), original]), "c2", "manual_undo", iso(T0 + 3000));
    expect(voided.totalReps).toBe(1);
    expect(latestCountedRep(voided)?.clientEventId).toBe("c1");
    expect(restoreRep(voided, original).totalReps).toBe(2);
  });

  it("finds no rep to undo in an empty workout", () => {
    expect(latestCountedRep(detail())).toBeNull();
  });
});

describe("next rep", () => {
  it("follows the Cindy order", () => {
    const fivePulls = Array.from({ length: 5 }, (_, i) => serverRep(i + 1));
    expect(expectedMovement(detail())).toBe("pull_up");
    expect(expectedMovement(detail(fivePulls))).toBe("push_up");
  });

  it("stamps reps in server time, never before the last counted rep", () => {
    expect(nextPerformedAt(detail([], 3000), T0)).toBe(iso(T0 + 3000));
    // Phone clock says T0, but the last rep is at T0 + 9 s: stay in order.
    expect(nextPerformedAt(detail([serverRep(9)]), T0)).toBe(iso(T0 + 9000));
  });
});

describe("applyPending", () => {
  it("re-adds reps still on their way and keeps undos still on their way", () => {
    const server = detail([serverRep(1), serverRep(2)]);
    const merged = applyPending(server, [newRep(3)], [{ clientEventId: "c2", reason: "manual_undo" }], iso(T0));
    expect(merged.reps.map((r) => r.clientEventId)).toEqual(["c1", "c2", "c3"]);
    expect(merged.reps[1]!.voidedReason).toBe("manual_undo");
    expect(merged.totalReps).toBe(2);
  });

  it("uses the server's copy once it has the rep, and drops reps that aren't pending", () => {
    const merged = applyPending(detail([serverRep(1), serverRep(2)]), [newRep(2)], [], iso(T0));
    expect(merged.reps.map((r) => r.id)).toEqual(["s1", "s2"]);
    expect(applyPending(detail([serverRep(1)]), [], [], iso(T0)).totalReps).toBe(1);
  });
});
