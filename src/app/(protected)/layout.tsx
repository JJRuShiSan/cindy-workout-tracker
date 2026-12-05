import type { ReactNode } from "react";
import { AppShell } from "@/components/nav/app-shell";

/** Top navbar + scroll area. No auth checks here: src/lib/supabase/proxy.ts enforces auth. */
export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
