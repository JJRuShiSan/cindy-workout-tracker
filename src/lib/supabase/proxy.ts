import { NextResponse, type NextRequest } from "next/server";

/**
 * Auth enforcement layer, called from src/proxy.ts (Next 16 "proxy", formerly middleware) on every request.
 *
 * TODO:
 * - create a Supabase server client bound to request/response cookies
 * - call auth.getUser() to refresh the session
 * - redirect guests away from /start, /dashboard, /history, /account, /workouts/*
 */
export async function updateSession(request: NextRequest) {
  return NextResponse.next({ request });
}
