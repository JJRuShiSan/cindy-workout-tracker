import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Check your email" };

export default async function SignupConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-black">Check your email</h1>
      <p className="text-lg text-neutral-300">
        We sent a confirmation link to{" "}
        {email ? <span className="font-semibold text-neutral-50">{email}</span> : "your inbox"}. Open
        it on this device to finish signing up.
      </p>
      <p className="text-neutral-500">Nothing there? Check spam, or wait a minute and try again.</p>
      <Link href="/login" className={buttonClasses({ variant: "secondary", size: "lg", className: "w-full" })}>
        Back to sign in
      </Link>
    </div>
  );
}
