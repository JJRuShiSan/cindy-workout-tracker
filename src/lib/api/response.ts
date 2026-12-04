import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import type { ApiErrorCode, ApiResponse } from "@/types/api";
import { mapError } from "./errors";

export function apiSuccess<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json({ ok: true, data }, { status, headers: { "Cache-Control": "no-store" } });
}

export function apiError(
  code: ApiErrorCode,
  message: string,
  status: number,
  details?: unknown,
): NextResponse<ApiResponse<never>> {
  return NextResponse.json(
    { ok: false, error: { code, message, details } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export const unauthorized = () => apiError("unauthorized", "Sign in to continue.", 401);

/** 400 with each problem keyed by its field path (e.g. "reps.0.performedAt"). */
export function invalidInput(error: z.ZodError, message = "Some of the values aren't valid.") {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    fields[key] ??= issue.message;
  }
  return apiError("invalid_input", message, 400, { fields });
}

/** Maps thrown errors (AppError, Postgres and trigger errors) to the envelope; anything else is a logged 500. */
export function handleApiError(error: unknown): NextResponse<ApiResponse<never>> {
  const mapped = mapError(error);
  if (mapped) return apiError(mapped.code, mapped.message, mapped.status);
  console.error("[api] unexpected error", error);
  return apiError("internal_error", "Something went wrong. Please try again.", 500);
}

export type JsonBody = { ok: true; body: unknown } | { ok: false; response: NextResponse<ApiResponse<never>> };

/**
 * The request body as JSON. An empty body gives `undefined` (the schema
 * decides whether that's allowed); a body that isn't valid JSON is a 400.
 */
export async function readJson(request: Request): Promise<JsonBody> {
  const text = await request.text();
  if (text.trim() === "") return { ok: true, body: undefined };
  try {
    return { ok: true, body: JSON.parse(text) };
  } catch {
    return { ok: false, response: apiError("invalid_input", "The request body isn't valid JSON.", 400) };
  }
}
