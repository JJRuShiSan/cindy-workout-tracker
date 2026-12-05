import type { ReactNode } from "react";
import { AppShell } from "@/components/nav/app-shell";

/** Dashboard, History, Account: the top navbar + one scroll area. (Start has its own full-screen layout.) */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
