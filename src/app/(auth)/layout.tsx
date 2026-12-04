import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-10 pt-10">
      <Link href="/" className="text-sm font-bold uppercase tracking-widest text-brand">
        CindyTracker
      </Link>
      <div className="mt-10 flex-1">{children}</div>
    </main>
  );
}
