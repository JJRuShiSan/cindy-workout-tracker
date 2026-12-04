import { z } from "zod";

export const workoutIdSchema = z.uuid();

// TODO: fill in fields.
export const createWorkoutSchema = z.object({});
export const updateWorkoutSchema = z.object({}); // { action: "start" | "finish" | "abandon" }
