/**
 * Public Supabase settings, safe for the browser. Each `process.env.NEXT_PUBLIC_*`
 * is written out in full so Next.js can inline it at build time.
 *
 * The key is Supabase's publishable key (`sb_publishable_…`); the older
 * `NEXT_PUBLIC_SUPABASE_ANON_KEY` name is still accepted.
 */
export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.",
    );
  }
  return { url, key };
}
