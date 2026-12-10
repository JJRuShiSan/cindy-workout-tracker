import type { Metadata } from "next";
import Link from "next/link";
import { AUTH_TAGLINE, authCardClass, AuthBrand } from "@/components/auth/auth-brand";
import { pillButtonClass } from "@/components/pill-button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Verify your email · CindyScore" };

/**
 * After sign up (docs/design/verify-email.png): the sign-in top, then a card
 * saying to check your email, and DONE back to sign in.
 */
export default function SignupConfirmPage() {
  return (
    <>
      <AuthBrand title="Verify your email">{AUTH_TAGLINE}</AuthBrand>
      <section aria-labelledby="check-title" className={cn(authCardClass, "pb-6 pt-[13px] text-center text-text")}>
        <h2 id="check-title" className="flex min-h-[50px] items-center justify-center text-h1 leading-6">
          Check Your Email!
        </h2>
        <p className="mx-auto mt-[11px] flex min-h-[77px] max-w-[301px] items-center justify-center text-body">
          We have sent an email address to you. Click verify to verify your email.
        </p>
        <Link href="/login" className={pillButtonClass("primary", "mt-[13px] w-[233px]")}>
          Done
        </Link>
      </section>
    </>
  );
}
