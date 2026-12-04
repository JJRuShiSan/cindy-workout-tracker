import type { ReactNode } from "react";

/** Pure passthrough. No auth checks here: src/lib/supabase/proxy.ts enforces auth. */
export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return children;
}
