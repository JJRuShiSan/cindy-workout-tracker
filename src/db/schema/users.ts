import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Mirrors auth.users. Rows are created by a DB trigger, never by the app. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  displayName: text("display_name"),
  welcomeSentAt: timestamp("welcome_sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
