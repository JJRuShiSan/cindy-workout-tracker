import { notImplemented } from "@/lib/api/response";

// Thin: authenticate → Zod safeParse → delegate to a service → apiSuccess / handleApiError.
// GET profile · PATCH display name.

export async function GET() {
  return notImplemented();
}

export async function PATCH() {
  return notImplemented();
}
