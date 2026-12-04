import { notImplemented } from "@/lib/api/response";

// Thin: authenticate → Zod safeParse → delegate to a service → apiSuccess / handleApiError.
// PKCE: exchange ?code= for a session, then send the welcome email once.

export async function GET() {
  return notImplemented();
}
