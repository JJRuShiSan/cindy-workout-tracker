import type { Metadata } from "next";
import { LiveWorkoutScreen } from "@/components/live-workout-screen";

export const metadata: Metadata = { title: "Practice" };

/**
 * Temporary: the live screen with its camera test modes, moved here from `/`
 * when `/` became the landing page. Unprotected on purpose. Remove once the
 * real live screen at /workouts/[id]/live is built.
 */
export default function PracticePage() {
  return <LiveWorkoutScreen />;
}
