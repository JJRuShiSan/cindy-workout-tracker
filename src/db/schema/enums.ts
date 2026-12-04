import { pgEnum } from "drizzle-orm/pg-core";
import { MOVEMENTS } from "@/lib/cindy";

export const workoutStatusEnum = pgEnum("workout_status", [
  "setup",
  "in_progress",
  "completed",
  "abandoned",
]);
export const workoutScalingEnum = pgEnum("workout_scaling", ["rx", "scaled"]);
export const movementEnum = pgEnum("movement", MOVEMENTS);
export const repSourceEnum = pgEnum("rep_source", ["camera", "manual"]);
export const voidedReasonEnum = pgEnum("voided_reason", ["manual_undo", "review"]);
