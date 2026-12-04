import type { Metadata } from "next";
import { FinishView } from "./finish-view";

export const metadata: Metadata = { title: "Finish" };

export default async function FinishPage({ params }: { params: Promise<{ workoutId: string }> }) {
  const { workoutId } = await params;
  return <FinishView workoutId={workoutId} />;
}
