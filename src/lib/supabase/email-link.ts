import "server-only";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "./server";

/**
 * Turn an email link into a signed-in session (sets the auth cookies).
 * Used by /api/auth/callback and /api/auth/confirm, so those routes don't
 * call the Supabase SDK themselves (CLAUDE.md: SDK only in lib/supabase and
 * (auth)/actions.ts).
 *
 * Returns true when the user is now signed in.
 */

/** Default email template: PKCE `?code=`. Only works in the browser that signed up. */
export async function signInWithEmailCode(code: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return !error;
}

/** Custom email template: `?token_hash=&type=`. Works on any device. */
export async function signInWithEmailToken(tokenHash: string, type: EmailOtpType): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  return !error;
}
