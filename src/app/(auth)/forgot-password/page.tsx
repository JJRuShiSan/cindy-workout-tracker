import type { Metadata } from "next";
import { AUTH_TAGLINE, AuthBrand } from "@/components/auth/auth-brand";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password · CindyScore" };

/** Forgot password (Figma): the sign-in top, then the "Enter Your Email!" card. */
export default function ForgotPasswordPage() {
  return (
    <>
      <AuthBrand title="Forgot password">{AUTH_TAGLINE}</AuthBrand>
      <ForgotPasswordForm />
    </>
  );
}
