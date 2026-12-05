import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/signup-form";
import { PillHeading } from "@/components/pill-heading";

export const metadata: Metadata = { title: "Create account · CindyTracker" };

export default function SignupPage() {
  return (
    <>
      <PillHeading as="h1">Create account</PillHeading>
      <div className="px-6">
        <p className="mb-7 mt-4 text-[17px] font-light text-night-muted">Save every attempt and track your best score.</p>
        <SignupForm />
      </div>
    </>
  );
}
