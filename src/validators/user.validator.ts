import { z } from "zod";
import { DISPLAY_NAME_MAX } from "./auth.validator";

/** PATCH /api/users/me. An empty name clears it. */
export const updateMeSchema = z.strictObject({
  displayName: z
    .string()
    .trim()
    .max(DISPLAY_NAME_MAX, `Keep your name under ${DISPLAY_NAME_MAX} characters`)
    .nullable()
    .transform((v) => (v ? v : null)),
});

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
