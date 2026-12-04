import { z } from "zod";
import { displayNameSchema } from "./user.validator";

export const loginSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
  next: z.string().optional(),
});

export const signupSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters"),
  displayName: displayNameSchema.optional().or(z.literal("").transform(() => undefined)),
});
