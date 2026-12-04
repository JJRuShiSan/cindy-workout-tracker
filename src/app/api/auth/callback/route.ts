import { NextResponse, type NextRequest } from "next/server";
import { AFTER_SIGN_IN, safeNextPath, SIGN_IN_PATH } from "@/lib/auth-routes";
import { siteOrigin } from "@/lib/site-url";
import { signInWithEmailCode } from "@/lib/supabase/email-link";
import { authCallbackSchema } from "@/validators/auth.validator";

/**
 * Landing point of the default confirmation email (PKCE): exchanges `?code=`
 * for a session, then sends the person on. This is a browser navigation, so
 * it answers with redirects, not JSON.
 *
 * TODO (optional, needs Resend + a domain): send the welcome email once,
 * gated by users.welcome_sent_at.
 */
export async function GET(request: NextRequest) {
  const parsed = authCallbackSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  const params = parsed.success ? parsed.data : {};

  if (params.code && (await signInWithEmailCode(params.code))) {
    return redirectTo(safeNextPath(params.next, AFTER_SIGN_IN));
  }

  // Expired or already-used link, or opened in another browser.
  const reason = params.error_code === "otp_expired" ? "link_expired" : "link_invalid";
  return redirectTo(`${SIGN_IN_PATH}?error=${reason}`);
}

/**
 * Absolute redirect on the address the browser used. Not request.nextUrl.origin:
 * with `next dev -H 0.0.0.0` that is http://0.0.0.0:3000, which browsers refuse.
 */
async function redirectTo(path: string) {
  return NextResponse.redirect(new URL(path, await siteOrigin()));
}
