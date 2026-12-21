import type { Metadata } from "next";
import { AUTH_TAGLINE, AuthBrand } from "@/components/auth/auth-brand";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { getSignedInUser } from "@/lib/supabase/session";

export const metadata: Metadata = { title: "Change password · CindyScore" };

/**
 * Change password (Figma): where the reset link lands. The link signs the
 * person in, and src/proxy.ts sends anyone not signed in to /login, so the
 * email shown here is the one the link was sent to.
 */
export default async function ResetPasswordPage() {
  const user = await getSignedInUser();
  return (
    <>
      <AuthBrand title="Change password">{AUTH_TAGLINE}</AuthBrand>
      <ResetPasswordForm email={user?.email ?? ""} />
    </>
  );
}
