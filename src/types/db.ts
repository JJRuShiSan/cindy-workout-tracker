import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { repEvents, users, workouts } from "@/db/schema";

export type User = InferSelectModel<typeof users>;
export type Workout = InferSelectModel<typeof workouts>;
export type NewWorkout = InferInsertModel<typeof workouts>;
export type RepEvent = InferSelectModel<typeof repEvents>;
export type NewRepEvent = InferInsertModel<typeof repEvents>;
