import { pgTable, real, timestamp, uuid } from "drizzle-orm/pg-core";
import { movementEnum, repSourceEnum, voidedReasonEnum } from "./enums";
import { workouts } from "./workouts";

/** One counted rep = one row. Corrections void, never delete. */
export const repEvents = pgTable("rep_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  workoutId: uuid("workout_id")
    .notNull()
    .references(() => workouts.id, { onDelete: "cascade" }),
  /** Client-generated; unique per workout so retries are idempotent. */
  clientEventId: uuid("client_event_id").notNull(),
  movement: movementEnum("movement").notNull(),
  source: repSourceEnum("source").notNull(),
  /** Lowest landmark visibility during the rep; null for manual reps. */
  confidence: real("confidence"),
  performedAt: timestamp("performed_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  voidedAt: timestamp("voided_at", { withTimezone: true }),
  voidedReason: voidedReasonEnum("voided_reason"),
});

// TODO: unique (workout_id, client_event_id) + indexes — mirror the migration.
