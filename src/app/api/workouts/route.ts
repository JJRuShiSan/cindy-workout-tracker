import { notImplemented } from "@/lib/api/response";

// Thin: authenticate → Zod safeParse → delegate to a service → apiSuccess / handleApiError.
// GET list · POST create workout (status: setup).

export async function GET() {
  return notImplemented();
}

export async function POST() {
  return notImplemented();
}
