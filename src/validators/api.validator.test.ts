import { describe, expect, it } from "vitest";
import { LOG_REPS_MAX, logRepsSchema, voidRepSchema } from "./rep-event.validator";
import { updateMeSchema } from "./user.validator";
import { createWorkoutSchema, listWorkoutsQuerySchema, updateWorkoutSchema } from "./workout.validator";

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const rep = (n: number, extra: Record<string, unknown> = {}) => ({
  clientEventId: uuid(n),
  movement: "pull_up",
  source: "camera",
  confidence: 0.9,
  performedAt: "2026-12-05T10:00:00.000Z",
  ...extra,
});

describe("createWorkoutSchema", () => {
  it("defaults to rx with no note", () => {
    expect(createWorkoutSchema.parse({})).toEqual({ scaling: "rx", notes: null });
  });

  it("trims the note and turns a blank one into null", () => {
    expect(createWorkoutSchema.parse({ scaling: "scaled", notes: "  ring rows " }).notes).toBe("ring rows");
    expect(createWorkoutSchema.parse({ notes: "   " }).notes).toBeNull();
  });

  it("rejects a time cap or status sent by the client", () => {
    expect(createWorkoutSchema.safeParse({ timeCapSeconds: 60 }).success).toBe(false);
    expect(createWorkoutSchema.safeParse({ status: "completed" }).success).toBe(false);
  });
});

describe("updateWorkoutSchema", () => {
  it("accepts the three actions only", () => {
    for (const action of ["start", "finish", "abandon"]) {
      expect(updateWorkoutSchema.safeParse({ action }).success).toBe(true);
    }
    expect(updateWorkoutSchema.safeParse({ action: "complete" }).success).toBe(false);
    expect(updateWorkoutSchema.safeParse(undefined).success).toBe(false);
  });
});

describe("listWorkoutsQuerySchema", () => {
  it("reads query strings", () => {
    expect(listWorkoutsQuerySchema.parse({ limit: "5", status: "completed" })).toEqual({ limit: 5, status: "completed" });
    expect(listWorkoutsQuerySchema.parse({}).limit).toBe(100);
    expect(listWorkoutsQuerySchema.safeParse({ limit: "0" }).success).toBe(false);
  });
});

describe("logRepsSchema", () => {
  it("accepts camera and manual reps", () => {
    const parsed = logRepsSchema.parse({ reps: [rep(1), rep(2, { source: "manual", confidence: undefined })] });
    expect(parsed.reps[1]?.confidence).toBeNull();
  });

  it("requires a confidence for camera reps and none for manual reps", () => {
    expect(logRepsSchema.safeParse({ reps: [rep(1, { confidence: null })] }).success).toBe(false);
    expect(logRepsSchema.safeParse({ reps: [rep(1, { source: "manual", confidence: 0.5 })] }).success).toBe(false);
  });

  it("rejects bad values", () => {
    expect(logRepsSchema.safeParse({ reps: [] }).success).toBe(false);
    expect(logRepsSchema.safeParse({ reps: [rep(1, { movement: "burpee" })] }).success).toBe(false);
    expect(logRepsSchema.safeParse({ reps: [rep(1, { confidence: 1.5 })] }).success).toBe(false);
    expect(logRepsSchema.safeParse({ reps: [rep(1, { performedAt: "yesterday" })] }).success).toBe(false);
    expect(logRepsSchema.safeParse({ reps: [rep(1, { clientEventId: "abc" })] }).success).toBe(false);
  });

  it("rejects duplicate ids and oversized batches", () => {
    expect(logRepsSchema.safeParse({ reps: [rep(1), rep(1)] }).success).toBe(false);
    const many = Array.from({ length: LOG_REPS_MAX + 1 }, (_, i) => rep(i));
    expect(logRepsSchema.safeParse({ reps: many }).success).toBe(false);
  });
});

describe("voidRepSchema", () => {
  it("needs a client event id and a reason", () => {
    expect(voidRepSchema.safeParse({ clientEventId: uuid(1), reason: "manual_undo" }).success).toBe(true);
    expect(voidRepSchema.safeParse({ clientEventId: uuid(1), reason: "oops" }).success).toBe(false);
  });
});

describe("updateMeSchema", () => {
  it("trims, clears and limits the display name", () => {
    expect(updateMeSchema.parse({ displayName: "  Cindy " }).displayName).toBe("Cindy");
    expect(updateMeSchema.parse({ displayName: "" }).displayName).toBeNull();
    expect(updateMeSchema.parse({ displayName: null }).displayName).toBeNull();
    expect(updateMeSchema.safeParse({ displayName: "x".repeat(41) }).success).toBe(false);
  });
});
