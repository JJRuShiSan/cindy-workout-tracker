import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";

/**
 * Passthrough: no auth checks (src/lib/supabase/proxy.ts enforces auth)
 * and no data fetching. Only adds the page chrome with the bottom nav.
 */
export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
