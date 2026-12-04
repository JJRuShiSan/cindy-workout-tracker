import type { Metadata } from "next";
import { LiveWorkout } from "./live-workout";

export const metadata: Metadata = { title: "Live" };

export default async function LivePage({ params }: { params: Promise<{ workoutId: string }> }) {
  const { workoutId } = await params;
  return <LiveWorkout workoutId={workoutId} />;
}
