import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Create account · CindyTracker" };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-[34px] font-bold leading-tight tracking-[-0.03em] text-ink-strong">Create account</h1>
      <p className="mb-8 mt-2 text-[17px] font-light text-muted">Save every attempt and track your best score.</p>
      <SignupForm />
    </>
  );
}
