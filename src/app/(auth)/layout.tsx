import type { Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark, Wordmark } from "@/components/brand/logo";
import { PRIMARY } from "@/lib/theme";

/** Browser bar matches the dark screens. */
export const viewport: Viewport = { themeColor: PRIMARY };

/**
 * Shared dark shell for the sign-in screens. It is its own scroll container,
 * so the form still scrolls when the keyboard takes half the screen. Pages
 * render a PillHeading (flush left) and pad their own content.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-primary pb-[max(32px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))]">
      <header className="flex justify-center px-6">
        <Link
          href="/"
          className="flex min-h-11 flex-col items-center gap-2 rounded-md px-2 py-1 active:opacity-70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
        >
          <LogoMark size="md" className="short:hidden" />
          <Wordmark className="text-[20px]" />
        </Link>
      </header>
      <main className="flex flex-1 flex-col pt-8 short:pt-4">{children}</main>
    </div>
  );
}
