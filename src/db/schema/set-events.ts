import { sql } from "drizzle-orm";
import { boolean, index, integer, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { movementEnum } from "./enums";
import { workouts } from "./workouts";

/** One row per finished set. Undo sets voided_at; rows are never deleted. */
export const setEvents = pgTable(
  "set_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workoutId: uuid("workout_id")
      .notNull()
      .references(() => workouts.id, { onDelete: "cascade" }),
    movement: movementEnum("movement").notNull(),
    reps: integer("reps").notNull(),
    isPartial: boolean("is_partial").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`clock_timestamp()`),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
  },
  (t) => [index("idx_set_events_workout_created").on(t.workoutId, t.createdAt)],
);
