"use client";

import Link from "next/link";
import { ErrorBlock, LoadingBlock } from "@/components/query-state";
import { ScalingBadge, ScoreBadge } from "@/components/score-badge";
import { buttonClasses } from "@/components/ui/button";
import { useWorkoutStats, useWorkouts } from "@/hooks/use-workouts";
import { cn, formatDateTime } from "@/lib/utils";
import type { WorkoutDto } from "@/types/api";

export function HistoryList() {
  const workouts = useWorkouts();
  const stats = useWorkoutStats();

  if (workouts.isPending) return <LoadingBlock />;
  if (workouts.isError) return <ErrorBlock error={workouts.error} />;

  if (workouts.data.length === 0) {
    return (
      <div className="space-y-4 text-center text-neutral-400">
        <p>No attempts yet.</p>
        <Link href="/start" className={buttonClasses({ size: "lg", className: "w-full" })}>
          Start Cindy
        </Link>
      </div>
    );
  }

  const prIds = new Set(
    [stats.data?.prs.rx?.workoutId, stats.data?.prs.scaled?.workoutId].filter(Boolean),
  );

  return (
    <ul className="space-y-2">
      {workouts.data.map((w) => (
        <li key={w.id}>
          <Link
            href={hrefFor(w)}
            className="flex items-center justify-between rounded-2xl bg-neutral-900 px-4 py-3 active:bg-neutral-800"
          >
            <span className="flex flex-col gap-1">
              <span className="text-sm text-neutral-400">{formatDateTime(w.startedAt)}</span>
              <span className="flex items-center gap-2">
                <ScalingBadge scaling={w.scaling} />
                {prIds.has(w.id) ? (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-300">
                    PR
                  </span>
                ) : null}
                {w.status !== "completed" ? (
                  <span className="text-xs font-semibold uppercase text-neutral-500">
                    {w.status === "in_progress" ? "In progress" : "Abandoned"}
                  </span>
                ) : null}
              </span>
            </span>
            <ScoreBadge
              totalReps={w.totalReps}
              className={cn(w.status === "abandoned" && "text-neutral-600")}
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function hrefFor(w: WorkoutDto) {
  return w.status === "in_progress" ? `/workouts/${w.id}/live` : `/workouts/${w.id}/summary`;
}
