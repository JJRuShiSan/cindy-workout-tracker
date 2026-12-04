import { relations } from "drizzle-orm";
import { setEvents } from "./set-events";
import { users } from "./users";
import { workouts } from "./workouts";

export const usersRelations = relations(users, ({ many }) => ({
  workouts: many(workouts),
}));

export const workoutsRelations = relations(workouts, ({ one, many }) => ({
  user: one(users, { fields: [workouts.userId], references: [users.id] }),
  setEvents: many(setEvents),
}));

export const setEventsRelations = relations(setEvents, ({ one }) => ({
  workout: one(workouts, { fields: [setEvents.workoutId], references: [workouts.id] }),
}));
