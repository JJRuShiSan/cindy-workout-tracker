import type { ReactNode } from "react";

/** Passthrough — no data fetch. */
export default function WorkoutLayout({ children }: { children: ReactNode }) {
  return children;
}
