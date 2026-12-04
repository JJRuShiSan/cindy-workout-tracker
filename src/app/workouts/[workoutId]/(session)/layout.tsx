import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";

/** Finish + summary pages get the regular chrome with bottom nav. */
export default function SessionLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
