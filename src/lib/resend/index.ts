import "server-only";
import type { Resend } from "resend";

/** Lazy Resend singleton. Returns null when RESEND_* env vars are not set. */
export function getResend(): { resend: Resend; from: string } | null {
  // TODO: implement.
  throw new Error("Not implemented: getResend");
}
