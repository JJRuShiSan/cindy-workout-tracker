import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Mirrors auth.users (id references auth.users, on delete cascade). Rows are created by a DB trigger (trg_on_auth_user_created), never by the app. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  displayName: text("display_name"),
  welcomeSentAt: timestamp("welcome_sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
