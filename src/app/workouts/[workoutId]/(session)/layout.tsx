import type { ReactNode } from "react";
import { AppShell } from "@/components/nav/app-shell";

/** The summary after a workout: the top navbar, like the other signed-in screens. */
export default function SessionLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
