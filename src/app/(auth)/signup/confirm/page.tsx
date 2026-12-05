import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { PillHeading } from "@/components/pill-heading";
import { signupConfirmParamsSchema } from "@/validators/auth.validator";

export const metadata: Metadata = { title: "Check your email · CindyTracker" };

export default async function SignupConfirmPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Set by the sign-up action. Validated, and rendered as text only.
  const parsed = signupConfirmParamsSchema.safeParse(await searchParams);
  const email = parsed.success ? parsed.data.email : undefined;
  const inThisBrowser = <strong className="font-bold text-surface">in this browser</strong>;

  return (
    <>
      <div className="px-6">
        <div className="mb-6 grid size-16 place-items-center rounded-[20px] bg-white/10 text-accent-on-night short:hidden">
          <MailCheck size={30} strokeWidth={1.75} aria-hidden />
        </div>
      </div>
      <PillHeading as="h1">Check your email</PillHeading>
      <div className="px-6">
        <p className="mt-5 text-[17px] font-light leading-relaxed text-night-muted">
          {email ? (
            <>
              We sent a link to <strong className="break-all font-bold text-surface">{email}</strong>. Open it{" "}
              {inThisBrowser} to finish creating your account.
            </>
          ) : (
            <>
              We sent you a link. Open it {inThisBrowser} to finish creating your account.
            </>
          )}
        </p>
        <p className="mt-4 text-[15px] font-light text-night-muted">Can&apos;t find it? Check spam.</p>
        <ButtonLink href="/login" variant="secondary" on="night" className="mt-8">
          Back to sign in
        </ButtonLink>
      </div>
    </>
  );
}
