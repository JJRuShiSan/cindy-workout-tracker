import { sql } from "drizzle-orm";
import { index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { workoutScalingEnum, workoutStatusEnum } from "./enums";
import { users } from "./users";

export const workouts = pgTable(
  "workouts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: workoutStatusEnum("status").notNull().default("in_progress"),
    scaling: workoutScalingEnum("scaling").notNull().default("rx"),
    notes: text("notes"),
    timeCapSeconds: integer("time_cap_seconds").notNull().default(1200),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    /** Trigger-maintained (trg_sync_total_reps). NEVER write from app code. */
    totalReps: integer("total_reps").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_workouts_user_started").on(t.userId, t.startedAt),
    uniqueIndex("uq_workouts_one_in_progress_per_user")
      .on(t.userId)
      .where(sql`status = 'in_progress'`),
  ],
);
