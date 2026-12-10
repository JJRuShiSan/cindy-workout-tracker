import type { ReactNode } from "react";

/** The summary: one scroll area and no tab bar (the design has a Back button instead). */
export default function SessionLayout({ children }: { children: ReactNode }) {
  return <div className="h-full overflow-y-auto overscroll-contain pt-[env(safe-area-inset-top)]">{children}</div>;
}
