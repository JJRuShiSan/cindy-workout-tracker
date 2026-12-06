"use server";

/**
 * The ONLY place outside src/lib/supabase that calls the Supabase SDK directly
 * (it manages auth cookies).
 */

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { AFTER_SIGN_IN, safeNextPath, SIGN_IN_PATH } from "@/lib/auth-routes";
import { siteOrigin } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import type { AuthFormState } from "@/types/auth";
import { loginSchema, signupSchema } from "@/validators/auth.validator";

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
    case "signup_disabled":
      return "Sign-up is turned off right now.";
    default:
      return error.status === 429 ? "Too many attempts. Wait a few minutes and try again." : "Something went wrong. Try again.";
  }
}

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = { email: field(formData, "email") };
  const parsed = loginSchema.safeParse({ email: values.email, password: field(formData, "password") });
  if (!parsed.success) return { values, fieldErrors: fieldErrorsFrom(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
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

  const { email, password, displayName } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Read by the database trigger that creates the users row.
      data: displayName ? { display_name: displayName } : {},
      // Where the default confirmation email's link lands (PKCE ?code=).
      emailRedirectTo: `${await siteOrigin()}/api/auth/callback?next=${encodeURIComponent(AFTER_SIGN_IN)}`,
    },
  });
  if (error) return { values, error: friendlyAuthError(error) };

  // Same screen whether or not the email already had an account, so sign-up
  // can't be used to find out who is registered. The address is only echoed
  // back so people can spot a typo; the page validates it and shows it as text.
  redirect(`/signup/confirm?${new URLSearchParams({ email })}`);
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
