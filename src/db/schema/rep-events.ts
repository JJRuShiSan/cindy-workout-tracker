import { sql } from "drizzle-orm";
import { check, index, pgTable, real, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { movementEnum, repSourceEnum, voidedReasonEnum } from "./enums";
import { workouts } from "./workouts";

/**
 * One counted rep = one row. Corrections void, never delete. Mirrors
 * db/migrations (kept in sync by hand). Triggers there also enforce: movement
 * order (trg_check_rep_order), time cap with 60 s grace, void rules
 * (trg_check_rep_void), no deletes, and workouts.total_reps (trg_sync_total_reps).
 *
 * Insert with `onConflictDoNothing()` so a retried rep is a no-op.
 */
export const repEvents = pgTable(
  "rep_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workoutId: uuid("workout_id")
      .notNull()
      .references(() => workouts.id, { onDelete: "cascade" }),
    /** Client-generated; unique per workout so retries are idempotent. */
    clientEventId: uuid("client_event_id").notNull(),
    movement: movementEnum("movement").notNull(),
    source: repSourceEnum("source").notNull(),
    /** Lowest landmark visibility during the rep (0–1); null for manual reps. */
    confidence: real("confidence"),
    performedAt: timestamp("performed_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    voidedReason: voidedReasonEnum("voided_reason"),
  },
  (t) => [
    unique("uq_rep_events_workout_client_event").on(t.workoutId, t.clientEventId),
    index("ix_rep_events_workout_performed").on(t.workoutId, t.performedAt),
    check(
      "ck_rep_events_confidence",
      sql`(${t.source} = 'manual' and ${t.confidence} is null) or (${t.source} = 'camera' and ${t.confidence} between 0 and 1)`,
    ),
    check("ck_rep_events_voided", sql`(${t.voidedAt} is null) = (${t.voidedReason} is null)`),
  ],
);
