import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/public-env";

/** Browser Supabase client. Auth only; app data goes through /api. */
export function createClient() {
  const { supabaseUrl, supabaseAnonKey } = publicEnv();
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
