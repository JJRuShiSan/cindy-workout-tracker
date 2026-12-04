import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <>
      <h1 className="text-4xl font-black">Sign in</h1>
      <p className="mt-2 text-neutral-400">Pick up where you left off.</p>
      {error === "confirm_failed" ? (
        <p className="mt-6 rounded-2xl bg-red-950/60 p-4 text-red-200" role="alert">
          That confirmation link is invalid or has expired. Sign in, or sign up again.
        </p>
      ) : null}
      <LoginForm next={next} />
    </>
  );
}
