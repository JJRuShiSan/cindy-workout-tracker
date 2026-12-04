#!/usr/bin/env node
/**
 * Migration runner for node-pg-migrate.
 *
 *   node tools/run-pg-migrate.mjs up             apply pending migrations
 *   node tools/run-pg-migrate.mjs down [count]   roll back (default: 1)
 *   node tools/run-pg-migrate.mjs create <desc>  scaffold db/migrations/<ts>_<desc>.js
 *
 * Loads DIRECT_URL from .env (never the pooled URL: migrations need a session).
 */
import { existsSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runner } from "node-pg-migrate";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = join(root, "db", "migrations");
const [command, ...args] = process.argv.slice(2);

const TEMPLATE = `/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
exports.up = (pgm) => {};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.down = (pgm) => {};
`;

function create(description) {
  const slug = (description ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!slug) {
    console.error("Usage: npm run db:migrate:create -- <description>");
    process.exit(1);
  }
  const file = join(migrationsDir, `${Date.now()}_${slug}.js`);
  writeFileSync(file, TEMPLATE, { flag: "wx" });
  console.log(`Created ${file}`);
}

async function migrate(direction, count) {
  const envFile = join(root, ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const databaseUrl = process.env.DIRECT_URL;
  if (!databaseUrl) {
    console.error("DIRECT_URL is not set. Add it to .env (see .env.example).");
    process.exit(1);
  }
  await runner({
    databaseUrl,
    dir: migrationsDir,
    direction,
    count,
    migrationsTable: "pgmigrations",
    checkOrder: true,
    log: (msg) => console.log(msg),
  });
}

try {
  switch (command) {
    case "up":
      await migrate("up", Infinity);
      break;
    case "down":
      await migrate("down", args[0] ? Number(args[0]) : 1);
      break;
    case "create":
      create(args.join(" "));
      break;
    default:
      console.error("Usage: run-pg-migrate.mjs <up|down [count]|create <description>>");
      process.exit(1);
  }
} catch (error) {
  console.error(error);
  process.exit(1);
}
