import "server-only";

/** Sends the welcome email once, gated by users.welcome_sent_at. Never throws. */
export async function sendWelcomeEmailOnce(_input: { userId: string; email: string }) {
  // TODO
  throw new Error("Not implemented: sendWelcomeEmailOnce");
}
