import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __cindyDb?: Database };

/**
 * Lazy Drizzle client. `prepare: false` keeps it safe behind Supabase's
 * transaction-mode pooler. Cached on globalThis so dev HMR doesn't leak pools.
 */
export function db(): Database {
  if (globalForDb.__cindyDb) return globalForDb.__cindyDb;
  const { DATABASE_URL, DIRECT_URL } = env();
  const client = postgres(DATABASE_URL ?? DIRECT_URL, { prepare: false, max: 5 });
  globalForDb.__cindyDb = drizzle(client, { schema });
  return globalForDb.__cindyDb;
}

export { schema };
