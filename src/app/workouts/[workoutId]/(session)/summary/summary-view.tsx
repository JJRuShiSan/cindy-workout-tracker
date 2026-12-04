"use client";

import Link from "next/link";
import { ErrorBlock, LoadingBlock } from "@/components/query-state";
import { ScalingBadge, ScoreBadge } from "@/components/score-badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardLabel } from "@/components/ui/card";
import { useWorkout } from "@/hooks/use-workout";
import { useWorkoutStats } from "@/hooks/use-workouts";
import { formatScore } from "@/lib/cindy";
import { cn, formatClock, formatDateTime } from "@/lib/utils";
import type { WorkoutDetailDto, WorkoutStatsDto } from "@/types/api";

export function SummaryView({ workoutId }: { workoutId: string }) {
  const workout = useWorkout(workoutId);
  const stats = useWorkoutStats();

  if (workout.isPending) return <LoadingBlock />;
  if (workout.isError) return <ErrorBlock error={workout.error} />;

  const w = workout.data;

  if (w.status === "in_progress") {
    return (
      <div className="space-y-4">
        <p className="text-lg">This workout is still in progress.</p>
        <Link href={`/workouts/${w.id}/live`} className={buttonClasses({ size: "lg", className: "w-full" })}>
          Back to the workout
        </Link>
      </div>
    );
  }

  const fullSets = w.events.filter((e) => !e.voidedAt && !e.isPartial).length;
  const undone = w.events.filter((e) => e.voidedAt).length;

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <p className="text-neutral-400">{formatDateTime(w.startedAt)}</p>
        <ScalingBadge scaling={w.scaling} />
      </header>

      <Card className="flex flex-col items-center py-8">
        <CardLabel>{w.status === "abandoned" ? "Abandoned" : "Score"}</CardLabel>
        <ScoreBadge
          totalReps={w.totalReps}
          size="xl"
          showLabels
          className={cn("mt-3", w.status === "abandoned" && "text-neutral-500")}
        />
        <p className="mt-3 text-neutral-400">{w.totalReps} total reps</p>
      </Card>

      {w.status === "completed" && stats.data ? <PrComparison workout={w} stats={stats.data} /> : null}

      {w.notes ? (
        <Card>
          <CardLabel>Note</CardLabel>
          <p className="mt-1 whitespace-pre-wrap">{w.notes}</p>
        </Card>
      ) : null}

      <Splits splits={w.roundSplits} />

      <p className="text-center text-sm text-neutral-500">
        {fullSets} {fullSets === 1 ? "set" : "sets"} logged
        {undone > 0 ? ` · ${undone} undone` : ""}
      </p>

      <div className="grid grid-cols-2 gap-3 pt-2">
        <Link href="/dashboard" className={buttonClasses({ variant: "secondary", size: "lg" })}>
          Dashboard
        </Link>
        <Link href="/history" className={buttonClasses({ variant: "secondary", size: "lg" })}>
          History
        </Link>
      </div>
    </div>
  );
}

function PrComparison({ workout, stats }: { workout: WorkoutDetailDto; stats: WorkoutStatsDto }) {
  const earlier = stats.trend.filter(
    (t) => t.scaling === workout.scaling && t.workoutId !== workout.id && t.startedAt < workout.startedAt,
  );
  const label = workout.scaling === "rx" ? "Rx" : "Scaled";

  if (earlier.length === 0) {
    return (
      <Card className="text-center">
        <p className="text-lg font-bold">First {label} attempt logged.</p>
        <p className="text-neutral-400">This is the score to beat next time.</p>
      </Card>
    );
  }

  const previousBest = Math.max(...earlier.map((t) => t.totalReps));
  const diff = workout.totalReps - previousBest;

  return (
    <Card className={cn("text-center", diff > 0 && "border-2 border-emerald-500")}>
      {diff > 0 ? (
        <>
          <p className="text-2xl font-black text-emerald-400">New {label} PR!</p>
          <p className="text-neutral-300">
            +{diff} reps over your previous best ({formatScore(previousBest)})
          </p>
        </>
      ) : diff === 0 ? (
        <p className="text-lg font-bold">Tied your {label} PR ({formatScore(previousBest)})</p>
      ) : (
        <p className="text-lg">
          {Math.abs(diff)} reps off your {label} PR{" "}
          <span className="font-mono font-bold">{formatScore(previousBest)}</span>
        </p>
      )}
    </Card>
  );
}

function Splits({ splits }: { splits: number[] }) {
  if (splits.length === 0) return null;
  const fastest = Math.min(...splits);
  const slowest = Math.max(...splits);

  return (
    <Card>
      <CardLabel>Round splits</CardLabel>
      <ol className="mt-3 space-y-1.5">
        {splits.map((seconds, i) => (
          <li key={i} className="flex items-center gap-3">
            <span className="w-8 text-right font-mono text-sm text-neutral-500">{i + 1}</span>
            <span className="relative h-7 flex-1 overflow-hidden rounded-lg bg-neutral-800">
              <span
                className={cn(
                  "absolute inset-y-0 left-0 rounded-lg",
                  seconds === fastest ? "bg-emerald-500/60" : "bg-neutral-600",
                )}
                style={{ width: `${Math.max(8, (seconds / slowest) * 100)}%` }}
              />
            </span>
            <span className="w-14 text-right font-mono font-bold tabular-nums">{formatClock(seconds)}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
