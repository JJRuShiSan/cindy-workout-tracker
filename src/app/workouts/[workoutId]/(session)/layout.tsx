import type { ReactNode } from "react";

/** BottomNav wrapper for review + summary. */
export default function SessionLayout({ children }: { children: ReactNode }) {
  // TODO: render <BottomNav /> once it's built.
  return <main className="mx-auto max-w-lg px-6 pb-24">{children}</main>;
}
