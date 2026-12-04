import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { cindyDb?: Database };

/**
 * Lazy Drizzle client (postgres.js), created once per server process and kept
 * across dev hot reloads. `prepare: false` so it works behind Supabase's
 * transaction pooler.
 *
 * It connects as the table owner, so RLS does not apply: services must scope
 * every query by userId.
 */
export function db(): Database {
  if (!globalForDb.cindyDb) {
    const { DATABASE_URL, DIRECT_URL } = env();
    const url = DATABASE_URL ?? DIRECT_URL;
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    const client = postgres(url, {
      prepare: false,
      max: 5,
      ssl: local ? false : "require",
    });
    globalForDb.cindyDb = drizzle(client, { schema });
  }
  return globalForDb.cindyDb;
}

export { schema };
