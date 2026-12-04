import "server-only";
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
