import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfig } from "./config";

/** Browser Supabase client. Auth only; app data goes through /api. */
export function createClient() {
  return createBrowserClient(
    supabaseConfig().url,
    supabaseConfig().key,
  );
}
