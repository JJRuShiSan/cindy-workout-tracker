import type { Viewport } from "next";
import type { ReactNode } from "react";
import { PRIMARY } from "@/lib/theme";

/** Browser bar matches the dark screens. */
export const viewport: Viewport = { themeColor: PRIMARY };

/**
 * Shared shell for the sign-in screens (docs/design/login.png). Its own scroll
 * container, so the form still scrolls when the keyboard takes half the
 * screen. Pages start with AuthBrand (the logo 120 px from the top).
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="h-full overflow-y-auto bg-primary pb-[max(32px,env(safe-area-inset-bottom))] pt-[max(120px,env(safe-area-inset-top))] short:pt-[max(32px,env(safe-area-inset-top))]">
      <main className="px-6">{children}</main>
    </div>
  );
}
