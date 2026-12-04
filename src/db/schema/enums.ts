import { pgEnum } from "drizzle-orm/pg-core";
import { MOVEMENTS } from "@/lib/cindy";

export const workoutStatusEnum = pgEnum("workout_status", ["in_progress", "completed", "abandoned"]);
export const workoutScalingEnum = pgEnum("workout_scaling", ["rx", "scaled"]);
export const movementEnum = pgEnum("movement", MOVEMENTS);
