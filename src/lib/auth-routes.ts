/**
 * Which pages need an account, and where people go around sign-in.
 * Pure (no Next.js, no Supabase) so it can be unit tested.
 */

/** Pages that need a signed-in user. Guests are sent to /login. */
export const PROTECTED_PREFIXES = ["/start", "/dashboard", "/history", "/account", "/workouts", "/reset-password"] as const;

/** Pages only for guests. Signed-in users are sent on to AFTER_SIGN_IN. */
export const GUEST_ONLY_PREFIXES = ["/login", "/signup", "/forgot-password"] as const;

/** Guest-only pages matched exactly, never as a prefix (the landing page is `/`). */
export const GUEST_ONLY_EXACT = ["/"] as const;

export const SIGN_IN_PATH = "/login";
export const AFTER_SIGN_IN = "/dashboard";
/** Where the reset-password email link lands once it has signed the person in. */
export const RESET_PASSWORD_PATH = "/reset-password";

const matches = (path: string, prefixes: readonly string[]) =>
  prefixes.some((p) => path === p || path.startsWith(`${p}/`));

export const isProtectedPath = (path: string) => matches(path, PROTECTED_PREFIXES);
export const isGuestOnlyPath = (path: string) =>
  (GUEST_ONLY_EXACT as readonly string[]).includes(path) || matches(path, GUEST_ONLY_PREFIXES);

/**
 * A `next=` redirect target, only if it stays on this site. Anything else
 * (absolute URLs, `//evil.com`, `/\evil.com`, garbage) falls back, so links
 * can't bounce people to another website after signing in.
 */
export function safeNextPath(raw: string | null | undefined, fallback: string = AFTER_SIGN_IN): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  try {
    const base = "http://cindy.invalid";
    const url = new URL(raw, base);
    if (url.origin !== base) return fallback;
    // Check again after normalising: "/..//evil.com" becomes "//evil.com".
    const path = `${url.pathname}${url.search}${url.hash}`;
    if (path.startsWith("//") || path.startsWith("/\\")) return fallback;
    return path;
  } catch {
    return fallback;
  }
}
