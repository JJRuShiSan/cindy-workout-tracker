/**
 * Turns thrown errors into an API error (code, message, HTTP status).
 * Pure (no Next.js) so it can be unit tested; src/lib/api/response.ts wraps it.
 */

import type { ApiErrorCode } from "@/types/api";

/** An expected failure a service throws on purpose (e.g. a workout that isn't the user's). */
export class AppError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const notFound = (what: string) => new AppError("not_found", `${what} not found.`, 404);

export interface MappedError {
  code: ApiErrorCode;
  message: string;
  status: number;
}

/** Error codes raised by the triggers in db/migrations (see the first migration's header). */
const TRIGGER_ERRORS: Record<string, { code: ApiErrorCode; status: number }> = {
  CT001: { code: "rep_out_of_order", status: 409 },
  CT002: { code: "time_cap_exceeded", status: 422 },
  CT003: { code: "workout_not_live", status: 409 },
  CT004: { code: "rep_change_not_allowed", status: 409 },
  CT005: { code: "invalid_workout_change", status: 409 },
  CT006: { code: "invalid_workout_change", status: 409 },
};

interface PgErrorLike {
  code: string;
  message: string;
  constraint_name?: string;
}

/**
 * Drizzle wraps driver errors (DrizzleQueryError.cause), so look down the
 * cause chain for something shaped like a Postgres error (5-character SQLSTATE).
 */
export function findPgError(error: unknown): PgErrorLike | null {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current; depth++) {
    if (typeof current === "object") {
      const e = current as Record<string, unknown>;
      if (typeof e.code === "string" && /^[0-9A-Z]{5}$/.test(e.code) && typeof e.message === "string") {
        return e as unknown as PgErrorLike;
      }
      current = e.cause;
    } else {
      return null;
    }
  }
  return null;
}

/** Null means "unexpected": the caller answers 500 and logs it. */
export function mapError(error: unknown): MappedError | null {
  if (error instanceof AppError) {
    return { code: error.code, message: error.message, status: error.status };
  }

  const pg = findPgError(error);
  if (!pg) return null;

  const trigger = TRIGGER_ERRORS[pg.code];
  // Trigger messages are written for people, so pass them through.
  if (trigger) return { ...trigger, message: pg.message };

  switch (pg.code) {
    case "23505": // unique_violation
      if (pg.constraint_name === "uq_workouts_one_in_progress_per_user") {
        return {
          code: "workout_in_progress",
          message: "You already have a workout in progress. Finish or abandon it first.",
          status: 409,
        };
      }
      return { code: "conflict", message: "That already exists.", status: 409 };
    case "23514": // check_violation
    case "22P02": // invalid_text_representation (bad uuid, enum value)
    case "22007": // invalid_datetime_format
    case "22008": // datetime_field_overflow
      return { code: "invalid_input", message: "Some of the values aren't valid.", status: 400 };
    case "23503": // foreign_key_violation
      return { code: "not_found", message: "Something this refers to doesn't exist.", status: 404 };
    default:
      return null;
  }
}
