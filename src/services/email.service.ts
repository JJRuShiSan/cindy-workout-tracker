import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { render } from "react-email";
import { db } from "@/db";
import { users } from "@/db/schema";
import WelcomeEmail from "@/emails/welcome";
import { getResend } from "@/lib/resend";

export type WelcomeEmailResult = "sent" | "already_sent" | "not_configured" | "failed";

/**
 * Sends the welcome email exactly once per user. The send is claimed by
 * atomically setting users.welcome_sent_at; on failure the claim is released.
 * Never throws: a failed email must not break sign-in.
 */
export async function sendWelcomeEmailOnce(input: {
  userId: string;
  email: string;
  appUrl: string;
}): Promise<WelcomeEmailResult> {
  try {
    const mailer = getResend();
    if (!mailer) return "not_configured";

    const [claimed] = await db()
      .update(users)
      .set({ welcomeSentAt: new Date() })
      .where(and(eq(users.id, input.userId), isNull(users.welcomeSentAt)))
      .returning({ displayName: users.displayName });
    if (!claimed) return "already_sent";

    try {
      const element = WelcomeEmail({ displayName: claimed.displayName, appUrl: input.appUrl });
      const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
      const { error } = await mailer.resend.emails.send({
        from: mailer.from,
        to: input.email,
        subject: "Welcome to CindyTracker",
        html,
        text,
      });
      if (error) throw new Error(error.message);
      return "sent";
    } catch (error) {
      await db().update(users).set({ welcomeSentAt: null }).where(eq(users.id, input.userId));
      throw error;
    }
  } catch (error) {
    console.error("[email] welcome email failed", error);
    return "failed";
  }
}
