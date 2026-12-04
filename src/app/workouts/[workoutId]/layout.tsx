import type { ReactNode } from "react";

/** Passthrough: no data fetching. (live) and (session) add their own chrome. */
export default function WorkoutLayout({ children }: { children: ReactNode }) {
  return children;
}
