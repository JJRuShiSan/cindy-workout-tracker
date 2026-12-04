import "server-only";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

/**
 * Lazy Drizzle client (postgres.js). Use `prepare: false` so it works behind
 * Supabase's transaction pooler.
 */
export function db(): Database {
  // TODO: create once with drizzle(postgres(url, { prepare: false }), { schema }) and cache.
  throw new Error("Not implemented: db");
}

export { schema };
