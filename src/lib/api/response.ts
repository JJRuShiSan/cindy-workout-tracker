import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import type { ApiErrorCode, ApiFailure, ApiSuccess } from "@/types/api";
import { AppError } from "./errors";

export function apiSuccess<T>(data: T, status = 200): NextResponse<ApiSuccess<T>> {
  return NextResponse.json({ ok: true, data }, { status });
}

export function apiError(
  code: ApiErrorCode,
  message: string,
  status: number,
  details?: unknown,
): NextResponse<ApiFailure> {
  return NextResponse.json({ ok: false, error: { code, message, details } }, { status });
}

export function apiValidationError(error: z.ZodError): NextResponse<ApiFailure> {
  return apiError("validation_error", "Invalid request", 422, error.issues);
}

interface PgErrorLike {
  code?: string;
  message?: string;
  constraint_name?: string;
}

/** Postgres errors are often wrapped (e.g. DrizzleQueryError); walk the cause chain. */
function findPgError(error: unknown): PgErrorLike | null {
  let current: unknown = error;
  for (let depth = 0; current && depth < 5; depth++) {
    const candidate = current as PgErrorLike & { cause?: unknown };
    if (typeof candidate.code === "string" && /^[0-9A-Z]{5}$/.test(candidate.code)) {
      return candidate;
    }
    current = candidate.cause;
  }
  return null;
}

export function handleApiError(error: unknown): NextResponse<ApiFailure> {
  if (error instanceof AppError) {
    return apiError(error.code, error.message, error.status, error.details);
  }

  const pg = findPgError(error);
  if (pg) {
    switch (pg.code) {
      case "23505": // unique_violation
        if (pg.constraint_name === "uq_workouts_one_in_progress_per_user") {
          return apiError("conflict", "You already have a workout in progress", 409);
        }
        return apiError("conflict", "Already exists", 409);
      case "23514": // check_violation (incl. trigger-raised rule violations)
        return apiError("conflict", pg.message ?? "Rule violation", 409);
      case "23503": // foreign_key_violation
        return apiError("not_found", "Related record not found", 404);
      case "22P02": // invalid_text_representation (e.g. bad uuid)
        return apiError("bad_request", "Malformed identifier", 400);
    }
  }

  console.error("[api] unhandled error", error);
  return apiError("internal_error", "Something went wrong", 500);
}
