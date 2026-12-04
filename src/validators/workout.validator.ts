import { z } from "zod";
import { ROUND } from "@/lib/cindy";

/** Largest possible partial: one less than the biggest set. */
const MAX_PARTIAL_REPS = Math.max(...ROUND.map((s) => s.reps)) - 1;

export const workoutIdSchema = z.uuid({ message: "Invalid workout id" });

export const startWorkoutSchema = z.object({
  scaling: z.enum(["rx", "scaled"]).default("rx"),
  notes: z
    .string()
    .trim()
    .max(500, "Notes can be at most 500 characters")
    .nullish()
    .transform((v) => (v ? v : null)),
});
export type StartWorkoutInput = z.infer<typeof startWorkoutSchema>;

export const updateWorkoutSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("finish"),
    partialReps: z.number().int().min(0).max(MAX_PARTIAL_REPS).default(0),
  }),
  z.object({ action: z.literal("abandon") }),
]);
export type UpdateWorkoutInput = z.infer<typeof updateWorkoutSchema>;
