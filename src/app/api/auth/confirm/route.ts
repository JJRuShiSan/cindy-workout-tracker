import { NextResponse, type NextRequest } from "next/server";
import { AFTER_SIGN_IN, safeNextPath, SIGN_IN_PATH } from "@/lib/auth-routes";
import { siteOrigin } from "@/lib/site-url";
import { signInWithEmailToken } from "@/lib/supabase/email-link";
import { authConfirmSchema } from "@/validators/auth.validator";

/**
 * Landing point of a custom confirmation email template:
 *   {{ .SiteURL }}/api/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard
 * Verifies the token and signs the person in. Unlike /api/auth/callback this
 * works even when the link is opened on a different device. Browser
 * navigation, so it answers with redirects, not JSON.
 *
 * TODO (optional, needs Resend + a domain): send the welcome email once,
 * gated by users.welcome_sent_at.
 */
export async function GET(request: NextRequest) {
  const parsed = authConfirmSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));

  if (parsed.success && (await signInWithEmailToken(parsed.data.token_hash, parsed.data.type))) {
    return redirectTo(safeNextPath(parsed.data.next, AFTER_SIGN_IN));
  }

  return redirectTo(`${SIGN_IN_PATH}?error=link_invalid`);
}

/**
 * Absolute redirect on the address the browser used. Not request.nextUrl.origin:
 * with `next dev -H 0.0.0.0` that is http://0.0.0.0:3000, which browsers refuse.
 */
async function redirectTo(path: string) {
  return NextResponse.redirect(new URL(path, await siteOrigin()));
}
