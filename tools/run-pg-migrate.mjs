#!/usr/bin/env node
/**
 * Migration runner for node-pg-migrate. Loads DIRECT_URL from .env.
 *
 *   node tools/run-pg-migrate.mjs up [count]
 *   node tools/run-pg-migrate.mjs down [count]      (default: 1)
 *   node tools/run-pg-migrate.mjs create <description>
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Migration, runner } from "node-pg-migrate";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "db", "migrations");
const [command, arg] = process.argv.slice(2);

if (command === "create") {
  if (!arg) fail("Usage: npm run db:migrate:create -- <description>");
  const file = await Migration.create(arg, dir, { language: "js" });
  console.log(`Created ${path.relative(root, file)}`);
  process.exit(0);
}

if (command !== "up" && command !== "down") {
  fail("Usage: node tools/run-pg-migrate.mjs up|down [count] | create <description>");
}

const envFile = path.join(root, ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);
const url = process.env.DIRECT_URL;
if (!url) fail("DIRECT_URL is not set. Copy .env.example to .env and fill it in.");

const count = arg === undefined ? (command === "down" ? 1 : Infinity) : Number(arg);
if (!Number.isInteger(count) && count !== Infinity) fail(`Invalid count: ${arg}`);

const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);

try {
  const applied = await runner({
    // Supabase requires TLS; its certificate is signed by Supabase's own CA.
    databaseUrl: local ? url : { connectionString: url, ssl: { rejectUnauthorized: false } },
    dir,
    direction: command,
    count,
    migrationsTable: "pgmigrations",
    checkOrder: true,
    log: (msg) => console.log(msg),
  });
  console.log(applied.length ? `Done: ${applied.length} migration(s) ${command}.` : "Nothing to migrate.");
} catch (error) {
  fail(`Migration failed: ${error instanceof Error ? error.message : String(error)}`);
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
