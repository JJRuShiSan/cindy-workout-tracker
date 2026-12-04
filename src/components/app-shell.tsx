import type { ReactNode } from "react";
import { BottomNav } from "./bottom-nav";

/** Page chrome for everything except the live screen: content + bottom nav. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="mx-auto min-h-dvh max-w-lg px-4 pb-28 pt-6">{children}</main>
      <BottomNav />
    </>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="mb-6">
      <h1 className="text-3xl font-black tracking-tight">{title}</h1>
      {subtitle ? <p className="mt-1 text-neutral-400">{subtitle}</p> : null}
    </header>
  );
}
