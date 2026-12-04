import type { Metadata } from "next";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-4xl font-black">Create account</h1>
      <p className="mt-2 text-neutral-400">Save every attempt and track your PRs.</p>
      <SignupForm />
    </>
  );
}
