import type { Metadata } from "next";
import Link from "next/link";
import { AUTH_TAGLINE, authCardClass, AuthBrand } from "@/components/auth/auth-brand";
import { pillButtonClass } from "@/components/pill-button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Check your email · CindyScore" };

/**
 * After the forgot-password form: same layout as the sign-up check-your-email
 * screen (no Figma of its own), with the words for a password link. The same
 * for every email, so it never says whether an account exists.
 */
export default function ForgotPasswordSentPage() {
  return (
    <>
      <AuthBrand title="Check your email">{AUTH_TAGLINE}</AuthBrand>
      <section aria-labelledby="sent-title" className={cn(authCardClass, "pb-6 pt-[13px] text-center text-text")}>
        <h2 id="sent-title" className="flex min-h-[50px] items-center justify-center text-h1 leading-6">
          Check Your Email!
        </h2>
        <p className="mx-auto mt-[11px] flex min-h-[77px] max-w-[301px] items-center justify-center text-body">
          If that email has an account, we sent a link to change your password.
        </p>
        <Link href="/login" className={pillButtonClass("primary", "mt-[13px] w-[233px]")}>
          Done
        </Link>
      </section>
    </>
  );
}
