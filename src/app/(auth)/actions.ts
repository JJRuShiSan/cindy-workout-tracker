"use server";

/**
 * The ONLY place outside src/lib/supabase that calls the Supabase SDK directly
 * (it manages auth cookies).
 */

export async function login(_formData: FormData): Promise<void> {
  // TODO
  throw new Error("Not implemented: login");
}

export async function signup(_formData: FormData): Promise<void> {
  // TODO: redirect to /signup/confirm on success
  throw new Error("Not implemented: signup");
}

export async function logout(): Promise<void> {
  // TODO
  throw new Error("Not implemented: logout");
}
