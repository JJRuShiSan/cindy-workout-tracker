"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/app-shell";
import { ErrorBlock, LoadingBlock } from "@/components/query-state";
import { ScoreBadge } from "@/components/score-badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { useFinishWorkout, useWorkout } from "@/hooks/use-workout";
import { useCountdown } from "@/hooks/use-countdown";
import { nextMovement } from "@/lib/cindy";
import { cn, formatClock } from "@/lib/utils";
import type { WorkoutDetailDto } from "@/types/api";

export function FinishView({ workoutId }: { workoutId: string }) {
  const router = useRouter();
  const workout = useWorkout(workoutId);
  const status = workout.data?.status;

  useEffect(() => {
    if (status && status !== "in_progress") router.replace(`/workouts/${workoutId}/summary`);
  }, [status, workoutId, router]);

  if (workout.isPending) return <LoadingBlock />;
  if (workout.isError) return <ErrorBlock error={workout.error} />;
  if (workout.data.status !== "in_progress") return <LoadingBlock />;

  return <FinishForm workout={workout.data} receivedAt={workout.dataUpdatedAt} />;
}

function FinishForm({ workout, receivedAt }: { workout: WorkoutDetailDto; receivedAt: number }) {
  const router = useRouter();
  const finish = useFinishWorkout(workout.id);
  const [partial, setPartial] = useState(0);
  const { secondsLeft, isOver } = useCountdown({
    startedAt: workout.startedAt,
    timeCapSeconds: workout.timeCapSeconds,
    serverNow: workout.serverNow,
    receivedAt,
  });

  const next = nextMovement(workout.totalReps);
  const options = Array.from({ length: next.repsRemaining }, (_, i) => i);

  const onSave = () =>
    finish.mutate(
      { partialReps: partial },
      { onSuccess: () => router.replace(`/workouts/${workout.id}/summary`) },
    );

  return (
    <>
      <PageHeader
        title={isOver ? "Time!" : "Ending early"}
        subtitle={
          isOver ? "Nice work. One last thing:" : `${formatClock(secondsLeft)} was left on the clock.`
        }
      />

      <div className="space-y-6">
        <p className="text-xl">
          You were on{" "}
          <span className="font-bold">
            {next.repsRemaining} {next.label.toLowerCase()}
          </span>
          . How many did you finish?
        </p>

        <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Partial reps">
          {options.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={partial === n}
              onClick={() => setPartial(n)}
              className={cn(
                "h-14 rounded-2xl font-mono text-2xl font-black tabular-nums",
                partial === n ? "bg-brand text-brand-fg" : "bg-neutral-900 active:bg-neutral-800",
              )}
            >
              {n}
            </button>
          ))}
        </div>

        <div className="flex flex-col items-center rounded-3xl bg-neutral-900 py-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Final score</p>
          <ScoreBadge totalReps={workout.totalReps + partial} size="xl" showLabels className="mt-2" />
        </div>

        {finish.error ? <ErrorBlock error={finish.error} /> : null}

        <Button size="xl" className="w-full" onClick={onSave} disabled={finish.isPending}>
          {finish.isPending ? "Saving…" : "Save score"}
        </Button>

        {!isOver ? (
          <Link
            href={`/workouts/${workout.id}/live`}
            className={buttonClasses({ variant: "ghost", size: "lg", className: "w-full" })}
          >
            Back to the workout
          </Link>
        ) : null}
      </div>
    </>
  );
}
