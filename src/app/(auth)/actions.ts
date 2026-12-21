"use server";

/**
 * The ONLY place outside src/lib/supabase that calls the Supabase SDK directly
 * (it manages auth cookies).
 */

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { AFTER_SIGN_IN, RESET_PASSWORD_PATH, safeNextPath, SIGN_IN_PATH } from "@/lib/auth-routes";
import { siteOrigin } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import type { AuthFormState } from "@/types/auth";
import { forgotPasswordSchema, loginSchema, resetPasswordSchema, signupSchema } from "@/validators/auth.validator";

const field = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

type FieldKey = keyof NonNullable<AuthFormState["fieldErrors"]>;
const FIELD_KEYS: readonly unknown[] = ["displayName", "email", "password", "confirmPassword"] satisfies FieldKey[];
const isFieldKey = (key: unknown): key is FieldKey => FIELD_KEYS.includes(key);

function fieldErrorsFrom(error: z.ZodError): AuthFormState["fieldErrors"] {
  const out: NonNullable<AuthFormState["fieldErrors"]> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (isFieldKey(key) && !out[key]) out[key] = issue.message;
  }
  return out;
}

/** Supabase errors in plain words. Never says whether an email has an account. */
function friendlyAuthError(error: AuthError): string {
  if (error.name === "AuthSessionMissingError") return "This link has expired. Ask for a new one from Forgot Password.";
  switch (error.code) {
    case "invalid_credentials":
      return "Wrong email or password.";
    case "email_not_confirmed":
      return "Confirm your email first. The link is in your inbox (check spam too).";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts. Wait a few minutes and try again.";
    case "weak_password":
      return "Choose a stronger password.";
    case "email_address_invalid":
      return "That email address can't receive mail. Try another one.";
    case "email_address_not_authorized":
      return "Emails can't be sent to this address yet. Use the email of a Supabase team member while testing.";
    case "captcha_failed":
      return "We couldn't verify you're a person. Try the check again.";
    case "same_password":
      return "Choose a different password than your current one.";
    case "session_not_found":
    case "session_expired":
      return "This link has expired. Ask for a new one from Forgot Password.";
    case "signup_disabled":
      return "Sign-up is turned off right now.";
    default:
      return error.status === 429 ? "Too many attempts. Wait a few minutes and try again." : "Something went wrong. Try again.";
  }
}

/** Turnstile's hidden form field, sent to Supabase as the captcha token. `missing` means the check is on but the person hasn't done it. */
function captchaTokenFrom(formData: FormData): { token?: string; missing: boolean } {
  const token = field(formData, "cf-turnstile-response");
  return { token: token || undefined, missing: Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) && !token };
}

const CAPTCHA_MISSING = "Complete the check above, then try again.";

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = { email: field(formData, "email") };
  const parsed = loginSchema.safeParse({ email: values.email, password: field(formData, "password") });
  if (!parsed.success) return { values, fieldErrors: fieldErrorsFrom(parsed.error) };

  const captcha = captchaTokenFrom(formData);
  if (captcha.missing) return { values, error: CAPTCHA_MISSING };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    ...parsed.data,
    options: { captchaToken: captcha.token },
  });
  if (error) return { values, error: friendlyAuthError(error) };

  redirect(safeNextPath(field(formData, "next"), AFTER_SIGN_IN));
}

export async function signup(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = { displayName: field(formData, "displayName"), email: field(formData, "email") };
  const parsed = signupSchema.safeParse({
    ...values,
    password: field(formData, "password"),
    confirmPassword: field(formData, "confirmPassword"),
  });
  if (!parsed.success) return { values, fieldErrors: fieldErrorsFrom(parsed.error) };

  // Supabase verifies the token itself once captcha is on in its dashboard.
  const captcha = captchaTokenFrom(formData);
  if (captcha.missing) return { values, error: CAPTCHA_MISSING };

  const { email, password, displayName } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      captchaToken: captcha.token,
      // Read by the database trigger that creates the users row.
      data: displayName ? { display_name: displayName } : {},
      // Where the default confirmation email's link lands (PKCE ?code=).
      emailRedirectTo: `${await siteOrigin()}/api/auth/callback?next=${encodeURIComponent(AFTER_SIGN_IN)}`,
    },
  });
  if (error) return { values, error: friendlyAuthError(error) };

  // Same screen whether or not the email already had an account, so sign-up
  // can't be used to find out who is registered.
  redirect("/signup/confirm");
}

/**
 * Forgot password: emails a reset link. The answer is the same whether or not
 * the email has an account, so this can't be used to find out who is registered.
 */
export async function forgotPassword(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = { email: field(formData, "email") };
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return { values, fieldErrors: fieldErrorsFrom(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    // The link signs the person in (PKCE ?code=), then lands on the change-password page.
    redirectTo: `${await siteOrigin()}/api/auth/callback?next=${encodeURIComponent(RESET_PASSWORD_PATH)}`,
  });
  if (error) return { values, error: friendlyAuthError(error) };

  redirect("/forgot-password/sent");
}

/** Change password, for the person the reset link just signed in. Returns `done` so the form can show its prompt. */
export async function changePassword(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: field(formData, "password"),
    confirmPassword: field(formData, "confirmPassword"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: friendlyAuthError(error) };

  // A reset should also end any other session (a lost phone, someone else's sign-in).
  await supabase.auth.signOut({ scope: "others" });

  return { done: true };
}

/** Ends the session on this device only: signing out on a gym phone shouldn't end the laptop session. */
export async function endSession(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
}

/** Sign out from a plain form (works before JS loads). With JS, use `useSignOut`, which also clears what the browser holds. */
export async function logout(): Promise<void> {
  await endSession();
  redirect(SIGN_IN_PATH);
}
