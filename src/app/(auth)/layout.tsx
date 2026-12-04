import Link from "next/link";
import type { ReactNode } from "react";

/** Shared shell for sign-in screens. Scrolls if the keyboard needs the room. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full flex-col overflow-y-auto px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(20px,env(safe-area-inset-top))]">
      <Link
        href="/"
        className="self-start rounded-lg text-[17px] font-bold tracking-[-0.02em] text-ink-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        Cindy<span className="font-light text-accent-text">Tracker</span>
      </Link>
      <main className="flex flex-1 flex-col justify-center py-8">{children}</main>
    </div>
  );
}
