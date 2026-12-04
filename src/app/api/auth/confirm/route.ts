import { notImplemented } from "@/lib/api/response";

// Thin: authenticate → Zod safeParse → delegate to a service → apiSuccess / handleApiError.
// Token-hash email confirmation, then send the welcome email once.

export async function GET() {
  return notImplemented();
}
