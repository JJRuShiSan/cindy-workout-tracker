import type { Metadata } from "next";
import { LiveScreen } from "@/components/live/live-screen";

export const metadata: Metadata = { title: "Workout" };

/** The workout in progress: full screen, no navbar. */
export default async function LivePage({ params }: { params: Promise<{ workoutId: string }> }) {
  const { workoutId } = await params;
  return <LiveScreen workoutId={workoutId} />;
}
