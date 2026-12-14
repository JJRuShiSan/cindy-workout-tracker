import { z } from "zod";
import { MOVEMENTS } from "@/lib/cindy";

const landmarkSchema = z.strictObject({
  x: z.number(),
  y: z.number(),
  z: z.number(),
  visibility: z.number().min(0).max(1),
});

/** All 33 pose landmarks, or none (no person found in that frame). */
const landmarkListSchema = z.array(landmarkSchema).refine((l) => l.length === 0 || l.length === 33, {
  message: "A frame has 33 landmarks, or none",
});

const frameSchema = z.strictObject({
  t: z.number().min(0),
  /** Empty = no person found in this frame. */
  landmarks: landmarkListSchema,
  worldLandmarks: landmarkListSchema.optional(),
});

/** A landmark recording file (src/lib/pose/__fixtures__/README.md). */
export const poseRecordingSchema = z.strictObject({
  movement: z.enum(MOVEMENTS),
  expectedReps: z.number().int().min(0),
  expectedNoReps: z.number().int().min(0),
  fps: z.number().min(0),
  aspectRatio: z.number().positive().optional(),
  strict: z.boolean().optional(),
  view: z.enum(["front", "side", "angled"]).optional(),
  note: z.string().max(500).optional(),
  /**
   * The counter is known not to reach expectedReps on this clip. Replay then
   * expects exactly `reps` instead (so an improvement or a regression is noticed),
   * and `reason` says why.
   */
  knownGap: z.strictObject({ reps: z.number().int().min(0), reason: z.string().min(1).max(500) }).optional(),
  frames: z
    .array(frameSchema)
    .min(1, "A recording needs at least one frame")
    .refine((frames) => frames.every((f, i) => i === 0 || f.t >= frames[i - 1]!.t), {
      message: "Frame times must not go backwards",
    }),
});
