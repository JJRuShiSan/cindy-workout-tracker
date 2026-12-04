import { relations } from "drizzle-orm";
import { repEvents } from "./rep-events";
import { users } from "./users";
import { workouts } from "./workouts";

export const usersRelations = relations(users, ({ many }) => ({
  workouts: many(workouts),
}));

export const workoutsRelations = relations(workouts, ({ one, many }) => ({
  user: one(users, { fields: [workouts.userId], references: [users.id] }),
  repEvents: many(repEvents),
}));

export const repEventsRelations = relations(repEvents, ({ one }) => ({
  workout: one(workouts, { fields: [repEvents.workoutId], references: [workouts.id] }),
}));
