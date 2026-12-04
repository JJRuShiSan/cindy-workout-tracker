import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { setEvents, users, workouts } from "@/db/schema";

export type User = InferSelectModel<typeof users>;
export type Workout = InferSelectModel<typeof workouts>;
export type NewWorkout = InferInsertModel<typeof workouts>;
export type SetEvent = InferSelectModel<typeof setEvents>;
export type NewSetEvent = InferInsertModel<typeof setEvents>;

export type WorkoutStatus = Workout["status"];
export type WorkoutScaling = Workout["scaling"];
