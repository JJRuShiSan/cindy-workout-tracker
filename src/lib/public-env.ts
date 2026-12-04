/**
 * Public (browser-safe) env. NEXT_PUBLIC_* vars must be referenced literally
 * so Next.js can inline them at build time.
 */
export function publicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set");
  }
  return { supabaseUrl: url, supabaseAnonKey: anonKey };
}
