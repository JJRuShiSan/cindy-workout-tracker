import type { Metadata } from "next";
import { AUTH_TAGLINE, AuthBrand } from "@/components/auth/auth-brand";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Sign up · CindyScore" };

export default function SignupPage() {
  return (
    <>
      <AuthBrand title="Sign up">{AUTH_TAGLINE}</AuthBrand>
      <SignupForm />
    </>
  );
}
