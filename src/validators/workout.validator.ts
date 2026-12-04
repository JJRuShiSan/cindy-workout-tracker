import { z } from "zod";

export const workoutIdSchema = z.uuid("Not a valid workout id");

export const WORKOUT_NOTES_MAX = 280;
export const WORKOUT_LIST_LIMIT_MAX = 200;

export const workoutScalingSchema = z.enum(["rx", "scaled"]);
export const workoutStatusSchema = z.enum(["setup", "in_progress", "completed", "abandoned"]);

/** POST /api/workouts. The time cap is not up to the client: it always comes from src/lib/cindy.ts. */
export const createWorkoutSchema = z.strictObject({
  scaling: workoutScalingSchema.default("rx"),
  notes: z
    .string()
    .trim()
    .max(WORKOUT_NOTES_MAX, `Keep the note under ${WORKOUT_NOTES_MAX} characters`)
    .nullish()
    .transform((v) => (v ? v : null)),
});

/** PATCH /api/workouts/[id] */
export const updateWorkoutSchema = z.strictObject({
  action: z.enum(["start", "finish", "abandon"]),
});

/** GET /api/workouts?status=&limit= */
export const listWorkoutsQuerySchema = z.object({
  status: workoutStatusSchema.optional(),
  limit: z.coerce.number().int().min(1).max(WORKOUT_LIST_LIMIT_MAX).default(100),
});

export type CreateWorkoutInput = z.infer<typeof createWorkoutSchema>;
export type UpdateWorkoutInput = z.infer<typeof updateWorkoutSchema>;
export type ListWorkoutsQuery = z.infer<typeof listWorkoutsQuerySchema>;
