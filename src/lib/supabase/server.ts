import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";

/** Server Supabase client (route handlers, server actions, server components). */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    supabaseConfig().url,
    supabaseConfig().key,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
          } catch {
            // Read-only in Server Components; the middleware refreshes the session.
          }
        },
      },
    },
  );
}
