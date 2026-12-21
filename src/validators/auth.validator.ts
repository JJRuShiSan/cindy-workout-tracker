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

const confirmPassword = z.string().min(1, "Confirm your password");

interface PasswordPair {
  password: string;
  confirmPassword: string;
}

const passwordsMatch = (d: PasswordPair) => d.password === d.confirmPassword;

/**
 * `when` makes Zod run the comparison even if another field (e.g. the email)
 * failed, so every problem shows on one submit.
 */
const passwordsMatchParams = {
  message: "Passwords don't match",
  path: ["confirmPassword"],
  when: ({ value }: z.core.ParsePayload) => {
    const v = value as Partial<Record<keyof PasswordPair, unknown>> | null;
    return typeof v?.password === "string" && typeof v.confirmPassword === "string" && v.confirmPassword !== "";
  },
};

const newPassword = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters`);

/** Forgot password: just the email the reset link goes to. */
export const forgotPasswordSchema = z.object({ email });

/** Change password (after the reset link): the email is shown, not sent. */
export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword })
  .refine(passwordsMatch, passwordsMatchParams);

export const signupSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .max(DISPLAY_NAME_MAX, `Keep your name under ${DISPLAY_NAME_MAX} characters`)
      .transform((v) => (v === "" ? undefined : v))
      .optional(),
    email,
    password: newPassword,
    confirmPassword,
  })
  .refine(passwordsMatch, passwordsMatchParams);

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
