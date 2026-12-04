import "server-only";
import { z } from "zod";

/** Server env schema. Parsed lazily (on first use) so `next build` works without secrets. */
const serverEnvSchema = z
  .object({
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
    /** Older name for the publishable key. */
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
    /** Session pooler (5432). Migrations, and the app when DATABASE_URL is unset. */
    DIRECT_URL: z.string().regex(/^postgres(ql)?:\/\//, "must be a postgres:// URL"),
    /** Optional transaction pooler (6543) for the app at runtime. */
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "must be a postgres:// URL").optional(),
    NEXT_PUBLIC_SITE_URL: z.url().optional(),
    RESEND_API_KEY: z.string().min(1).optional(),
    RESEND_FROM_EMAIL: z.string().min(1).optional(),
  })
  .refine((e) => e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? e.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    message: "Set NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    path: ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"],
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

/** Validated server env. Throws a readable error naming the bad variables (never their values). */
export function env(): ServerEnv {
  if (cached) return cached;
  // Treat empty strings as unset, so `KEY=` in .env counts as missing.
  const raw = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ""));
  const result = serverEnvSchema.safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment variables (check .env):\n${problems}`);
  }
  cached = result.data;
  return cached;
}

export { serverEnvSchema };
