import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { PillHeading } from "@/components/pill-heading";
import { safeNextPath } from "@/lib/auth-routes";
import { loginPageParamsSchema } from "@/validators/auth.validator";

export const metadata: Metadata = { title: "Sign in · CindyTracker" };

const NOTICES = new Map<string, string>(Object.entries({
  link_expired: "That confirmation link has expired. Sign in, or sign up again to get a new one.",
  link_invalid:
    "That link didn't work. It may have been used already, or opened in a different browser from the one you signed up in. Try signing in.",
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
      <PillHeading as="h1">Sign in</PillHeading>
      <div className="px-6">
        <p className="mb-7 mt-4 text-[17px] font-light text-night-muted">Welcome back. Ready for another Cindy?</p>
        <LoginForm next={next ? safeNextPath(next) : undefined} notice={error ? NOTICES.get(error) : undefined} />
      </div>
    </>
  );
}
