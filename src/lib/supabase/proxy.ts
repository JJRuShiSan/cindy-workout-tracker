import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { AFTER_SIGN_IN, isGuestOnlyPath, isProtectedPath, SIGN_IN_PATH } from "@/lib/auth-routes";
import { supabaseConfig } from "./config";

/**
 * Auth enforcement layer, called from src/proxy.ts (Next 16 "proxy", formerly
 * middleware) on every request:
 * 1. Refreshes the Supabase session and writes the new auth cookies.
 * 2. Sends guests away from protected pages to /login?next=…, and signed-in
 *    users away from guest-only pages (the landing page, /login, /signup) to
 *    the dashboard. Both lists live in src/lib/auth-routes.ts.
 *
 * API routes are never redirected here; they answer 401 themselves.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseConfig();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        // Pass refreshed cookies to the page being rendered and back to the browser.
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [header, value] of Object.entries(headers)) response.headers.set(header, value);
      },
    },
  });

  // Don't run code between createServerClient and getClaims: it refreshes the session.
  // getClaims verifies the token's signature, so it can be trusted (unlike getSession).
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  if (!signedIn && isProtectedPath(pathname)) {
    const to = request.nextUrl.clone();
    to.pathname = SIGN_IN_PATH;
    to.search = "";
    to.searchParams.set("next", `${pathname}${search}`);
    return redirectKeepingCookies(to, response);
  }

  if (signedIn && isGuestOnlyPath(pathname)) {
    const to = request.nextUrl.clone();
    to.pathname = AFTER_SIGN_IN;
    to.search = "";
    return redirectKeepingCookies(to, response);
  }

  return response;
}

/** A redirect that still carries any refreshed auth cookies. */
function redirectKeepingCookies(to: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(to);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) redirect.headers.set(header, value);
  }
  return redirect;
}
