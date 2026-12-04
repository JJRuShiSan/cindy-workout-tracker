import "server-only";
import { NextResponse } from "next/server";
import type { ApiResponse } from "@/types/api";

export function apiSuccess<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json({ ok: true, data }, { status });
}

export function apiError(
  code: string,
  message: string,
  status: number,
  details?: unknown,
): NextResponse<ApiResponse<never>> {
  return NextResponse.json({ ok: false, error: { code, message, details } }, { status });
}

/** Map thrown errors (app errors, Postgres errors) to an envelope. */
export function handleApiError(_error: unknown): NextResponse<ApiResponse<never>> {
  // TODO: map known errors (unique violation, trigger check violation, …) to 4xx.
  return apiError("internal_error", "Something went wrong", 500);
}

/** Placeholder response for route handlers that aren't built yet. */
export function notImplemented(): NextResponse<ApiResponse<never>> {
  return apiError("not_implemented", "Not implemented yet", 501);
}
