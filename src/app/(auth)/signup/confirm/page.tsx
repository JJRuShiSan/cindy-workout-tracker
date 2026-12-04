import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Check your email · CindyTracker" };

export default function SignupConfirmPage() {
  return (
    <>
      <div className="mb-6 grid size-16 place-items-center rounded-[20px] bg-sunken text-accent-text">
        <MailCheck size={30} strokeWidth={1.75} aria-hidden />
      </div>
      <h1 className="text-[34px] font-bold leading-tight tracking-[-0.03em] text-ink-strong">Check your email</h1>
      <p className="mt-3 text-[17px] font-light leading-relaxed text-muted">
        We sent you a link to confirm your account. Open it to finish signing up.
      </p>
      <ul className="mt-6 space-y-3 text-[15px] text-ink">
        <li className="rounded-2xl bg-surface px-4 py-3 ring-1 ring-line">
          Open the link <span className="font-medium">in this browser</span>, on this device.
        </li>
        <li className="rounded-2xl bg-surface px-4 py-3 ring-1 ring-line">
          Nothing after a few minutes? Check your spam folder.
        </li>
      </ul>
      <Link
        href="/login"
        className="mt-8 flex h-14 items-center justify-center rounded-[20px] bg-surface text-[17px] font-bold text-ink-strong ring-1 ring-line active:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        Back to sign in
      </Link>
    </>
  );
}
