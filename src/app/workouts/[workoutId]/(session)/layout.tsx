import type { ReactNode } from "react";
import { AppShell } from "@/components/nav/app-shell";

/** Review + summary: the top navbar, like the other signed-in screens. */
export default function SessionLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <main className="mx-auto max-w-lg px-6 pb-10">{children}</main>
    </AppShell>
  );
}
