import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SummaryScreen } from "@/components/summary/summary-screen";

export const metadata: Metadata = { title: "Your workout" };

/**
 * After a workout (Review and Summary in one screen). `?from=live` marks the
 * visit right after the workout, which titles it "Check your reps".
 */
export default async function SummaryPage({
  params,
  searchParams,
}: {
  params: Promise<{ workoutId: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const [{ workoutId }, { from }] = await Promise.all([params, searchParams]);
  return (
    <>
      <SummaryScreen workoutId={workoutId} justFinished={from === "live"} />
      <SiteFooter />
    </>
  );
}
