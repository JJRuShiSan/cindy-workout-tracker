import "server-only";
import { Resend } from "resend";
import { env } from "@/lib/env";

let client: Resend | null | undefined;

/** Lazy Resend singleton. Returns null when email is not configured. */
export function getResend(): { resend: Resend; from: string } | null {
  const { RESEND_API_KEY, RESEND_FROM_EMAIL } = env();
  if (!RESEND_API_KEY || !RESEND_FROM_EMAIL) return null;
  client ??= new Resend(RESEND_API_KEY);
  return { resend: client, from: RESEND_FROM_EMAIL };
}
