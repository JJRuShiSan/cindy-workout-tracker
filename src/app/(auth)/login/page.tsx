import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { AUTH_TAGLINE, AuthBrand } from "@/components/auth/auth-brand";
import { safeNextPath } from "@/lib/auth-routes";
import { loginPageParamsSchema } from "@/validators/auth.validator";

export const metadata: Metadata = { title: "Sign in · CindyScore" };

const NOTICES = new Map<string, string>(Object.entries({
  link_expired: "That link has expired. Sign in, or ask for a new one with Forgot Password or Sign Up.",
  link_invalid:
    "That link didn't work. It may have been used already, or opened in a different browser from the one you asked for it in. Try signing in, or ask for a new link.",
}));

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = loginPageParamsSchema.safeParse(await searchParams);
  const { next, error } = parsed.success ? parsed.data : {};
  return (
    <>
      <AuthBrand title="Sign in">{AUTH_TAGLINE}</AuthBrand>
      <LoginForm next={next ? safeNextPath(next) : undefined} notice={error ? NOTICES.get(error) : undefined} />
    </>
  );
}
