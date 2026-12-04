import "server-only";
import { z } from "zod";

/** Server env schema. Parse lazily (on first use) so `next build` works without secrets. */
const serverEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  DIRECT_URL: z.string().min(1),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function env(): ServerEnv {
  // TODO: safeParse process.env once, cache, throw a readable error on failure.
  throw new Error("Not implemented: env");
}

export { serverEnvSchema };
