import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email")
  .pipe(z.email("Enter a valid email address"));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

/** Supabase's default minimum is 6; bcrypt ignores anything past 72 bytes. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
export const DISPLAY_NAME_MAX = 40;

export const signupSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(DISPLAY_NAME_MAX, `Keep your name under ${DISPLAY_NAME_MAX} characters`)
    .transform((v) => (v === "" ? undefined : v))
    .optional(),
  email,
  password: z
    .string()
    .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`)
    .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters`),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;

/** /login?next=&error= : anything malformed (e.g. repeated keys) is ignored. */
export const loginPageParamsSchema = z.object({
  next: z.string().optional().catch(undefined),
  error: z.string().optional().catch(undefined),
});

/** `?code=` from the default confirmation email (PKCE), plus Supabase's own error params. */
export const authCallbackSchema = z.object({
  code: z.string().min(1).optional(),
  next: z.string().optional(),
  error_code: z.string().optional(),
});

/** `?token_hash=&type=` from a custom confirmation email template. */
export const authConfirmSchema = z.object({
  token_hash: z.string().min(1),
  type: z.enum(["signup", "email", "invite", "magiclink", "recovery", "email_change"]),
  next: z.string().optional(),
});
