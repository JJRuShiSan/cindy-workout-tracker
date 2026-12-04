import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { workoutScalingEnum, workoutStatusEnum } from "./enums";
import { users } from "./users";

/**
 * Mirrors db/migrations (kept in sync by hand). Triggers there also enforce:
 * created in `setup`; status setup → in_progress → completed | abandoned (or
 * setup → abandoned); started_at / ended_at set by the server on status change;
 * scaling and time cap fixed once started.
 */
export const workouts = pgTable(
  "workouts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: workoutStatusEnum("status").notNull().default("setup"),
    scaling: workoutScalingEnum("scaling").notNull().default("rx"),
    notes: text("notes"),
    timeCapSeconds: integer("time_cap_seconds").notNull().default(1200),
    startedAt: timestamp("started_at", { withTimezone: true }),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    /** Trigger-maintained (trg_sync_total_reps). Never write from app code. */
    totalReps: integer("total_reps").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("uq_workouts_one_in_progress_per_user")
      .on(t.userId)
      .where(sql`${t.status} = 'in_progress'`),
    index("ix_workouts_user_created").on(t.userId, t.createdAt.desc()),
    check("ck_workouts_time_cap_positive", sql`${t.timeCapSeconds} > 0`),
    check("ck_workouts_total_reps_non_negative", sql`${t.totalReps} >= 0`),
    check(
      "ck_workouts_started",
      sql`${t.status} in ('setup', 'abandoned') or ${t.startedAt} is not null`,
    ),
    check(
      "ck_workouts_ended",
      sql`${t.status} not in ('completed', 'abandoned') or ${t.endedAt} is not null`,
    ),
  ],
);
