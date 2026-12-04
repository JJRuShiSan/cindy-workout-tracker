import { z } from "zod";

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Name can't be empty")
  .max(60, "Name can be at most 60 characters");

export const updateMeSchema = z.object({
  displayName: displayNameSchema.nullable(),
});
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
