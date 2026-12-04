import { describe, expect, it } from "vitest";
import { AppError, findPgError, mapError, notFound } from "./errors";

/** Shaped like postgres.js's PostgresError, wrapped the way Drizzle wraps it. */
const pg = (code: string, message = "boom", extra: Record<string, unknown> = {}) => {
  const inner = Object.assign(new Error(message), { code, ...extra });
  return Object.assign(new Error("Failed query: insert ..."), { cause: inner });
};

describe("mapError", () => {
  it("passes AppError through", () => {
    expect(mapError(notFound("Workout"))).toEqual({ code: "not_found", message: "Workout not found.", status: 404 });
    expect(mapError(new AppError("conflict", "nope", 409))?.status).toBe(409);
  });

  it.each([
    ["CT001", "rep_out_of_order", 409],
    ["CT002", "time_cap_exceeded", 422],
    ["CT003", "workout_not_live", 409],
    ["CT004", "rep_change_not_allowed", 409],
    ["CT005", "invalid_workout_change", 409],
    ["CT006", "invalid_workout_change", 409],
  ])("maps trigger error %s to %s (%i) with the trigger's message", (code, apiCode, status) => {
    expect(mapError(pg(code, "Rep 6 must be a push_up, not a pull_up."))).toEqual({
      code: apiCode,
      status,
      message: "Rep 6 must be a push_up, not a pull_up.",
    });
  });

  it("maps a second in-progress workout to workout_in_progress", () => {
    const mapped = mapError(pg("23505", "dup", { constraint_name: "uq_workouts_one_in_progress_per_user" }));
    expect(mapped).toMatchObject({ code: "workout_in_progress", status: 409 });
  });

  it("maps other unique violations to conflict", () => {
    expect(mapError(pg("23505", "dup", { constraint_name: "other" }))).toMatchObject({ code: "conflict", status: 409 });
  });

  it("maps bad values to invalid_input without leaking the database message", () => {
    const mapped = mapError(pg("22P02", 'invalid input syntax for type uuid: "x"'));
    expect(mapped).toMatchObject({ code: "invalid_input", status: 400 });
    expect(mapped?.message).not.toContain("uuid");
  });

  it("returns null for unexpected errors", () => {
    expect(mapError(new Error("kaboom"))).toBeNull();
    expect(mapError(pg("53300"))).toBeNull(); // too_many_connections
    expect(mapError("string")).toBeNull();
    expect(mapError(null)).toBeNull();
  });
});

describe("findPgError", () => {
  it("ignores codes that aren't SQLSTATEs", () => {
    expect(findPgError(Object.assign(new Error("x"), { code: "ECONNREFUSED" }))).toBeNull();
  });

  it("finds the error directly or down the cause chain", () => {
    expect(findPgError(Object.assign(new Error("x"), { code: "CT001" }))?.code).toBe("CT001");
    expect(findPgError(pg("CT002"))?.code).toBe("CT002");
  });
});
