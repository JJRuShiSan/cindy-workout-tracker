import "server-only";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { AppError } from "@/lib/api/errors";
import { createClient } from "./server";

export interface SignedInUser {
  id: string;
  email: string | null;
}

/**
 * The signed-in user for Server Components, verified with the Auth server
 * (getUser, not the unverified cookie). Null for guests. Protected pages can
 * rely on src/proxy.ts having already sent guests to /login.
 */
export async function getSignedInUser(): Promise<SignedInUser | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ? { id: data.user.id, email: data.user.email ?? null } : null;
}

/**
 * The signed-in user for route handlers. Null for guests (answer 401). If the
 * Auth server can't be reached it throws a 503 instead, so the app doesn't
 * mistake an outage for being signed out.
 */
export async function getApiUser(): Promise<SignedInUser | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error && isAuthRetryableFetchError(error)) {
    throw new AppError("service_unavailable", "Can't check your sign-in right now. Please try again.", 503);
  }
  return data.user ? { id: data.user.id, email: data.user.email ?? null } : null;
}
