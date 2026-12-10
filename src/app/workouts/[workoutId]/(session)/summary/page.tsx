import type { Metadata } from "next";
import { SummaryScreen } from "@/components/summary/summary-screen";

export const metadata: Metadata = { title: "Summary" };

/** After a workout, or opened from Home. */
export default async function SummaryPage({ params }: { params: Promise<{ workoutId: string }> }) {
  const { workoutId } = await params;
  return <SummaryScreen workoutId={workoutId} />;
}
