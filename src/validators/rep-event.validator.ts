import { z } from "zod";
import { MOVEMENTS, ROUND_REPS } from "@/lib/cindy";

/** Most reps one request can carry: a round's worth, enough to flush reps queued while offline. */
export const LOG_REPS_MAX = ROUND_REPS;

const repSchema = z
  .strictObject({
    /** Generated on the phone, so a retried request never counts the same rep twice. */
    clientEventId: z.uuid(),
    movement: z.enum(MOVEMENTS),
    source: z.enum(["camera", "manual"]),
    confidence: z.number().min(0).max(1).nullish(),
    performedAt: z.iso.datetime({ offset: true }),
  })
  .transform((rep) => ({ ...rep, confidence: rep.confidence ?? null }))
  .refine((rep) => (rep.source === "camera") === (rep.confidence !== null), {
    message: "Camera reps need a confidence between 0 and 1; manual reps have none",
    path: ["confidence"],
  });

/** POST /api/workouts/[id]/reps */
export const logRepsSchema = z.strictObject({
  reps: z
    .array(repSchema)
    .min(1, "Send at least one rep")
    .max(LOG_REPS_MAX, `Send at most ${LOG_REPS_MAX} reps at a time`)
    .refine((reps) => new Set(reps.map((r) => r.clientEventId)).size === reps.length, {
      message: "Each rep needs its own clientEventId",
    }),
});

/** PATCH /api/workouts/[id]/reps: void one rep (manual_undo live, review afterwards). */
export const voidRepSchema = z.strictObject({
  clientEventId: z.uuid(),
  reason: z.enum(["manual_undo", "review"]),
});

export type LogRepInput = z.infer<typeof repSchema>;
export type LogRepsInput = z.infer<typeof logRepsSchema>;
export type VoidRepInput = z.infer<typeof voidRepSchema>;
