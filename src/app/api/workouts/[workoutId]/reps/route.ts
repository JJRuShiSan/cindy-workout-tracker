import { notImplemented } from "@/lib/api/response";

// Thin: authenticate → Zod safeParse → delegate to a service → apiSuccess / handleApiError.
// POST log rep(s), idempotent by client_event_id · PATCH void a rep.

export async function POST() {
  return notImplemented();
}

export async function PATCH() {
  return notImplemented();
}
