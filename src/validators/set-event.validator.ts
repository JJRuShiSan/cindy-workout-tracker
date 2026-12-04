import { z } from "zod";
import { MOVEMENTS } from "@/lib/cindy";

export const logSetSchema = z.object({
  movement: z.enum(MOVEMENTS),
  /** total_reps the client saw before the tap; guards against duplicate submits. */
  afterTotalReps: z.number().int().min(0),
});
export type LogSetInput = z.infer<typeof logSetSchema>;

export const undoSetSchema = z.object({
  /** Optional guard: total_reps the client saw before pressing undo. */
  afterTotalReps: z.number().int().min(0).optional(),
});
export type UndoSetInput = z.infer<typeof undoSetSchema>;
