import type { Metadata } from "next";
import { SummaryView } from "./summary-view";

export const metadata: Metadata = { title: "Summary" };

export default async function SummaryPage({ params }: { params: Promise<{ workoutId: string }> }) {
  const { workoutId } = await params;
  return <SummaryView workoutId={workoutId} />;
}
