"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Countdown } from "@/components/countdown";
import { ErrorBlock } from "@/components/query-state";
import { ScoreBadge } from "@/components/score-badge";
import { TapButton } from "@/components/tap-button";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useCountdown, type CountdownPhase } from "@/hooks/use-countdown";
import { useAbandonWorkout, useLogSet, useUndoSet, useWorkout } from "@/hooks/use-workout";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { nextMovement, ROUND } from "@/lib/cindy";
import { cue } from "@/lib/feedback";
import { useLiveWorkoutStore } from "@/stores/live-workout.store";
import type { WorkoutDetailDto } from "@/types/api";

/** How long "TIME!" stays on screen before moving to the partial-reps step. */
const TIME_UP_DELAY_MS = 1500;

export function LiveWorkout({ workoutId }: { workoutId: string }) {
  const router = useRouter();
  const workout = useWorkout(workoutId);
  const status = workout.data?.status;

  useEffect(() => {
    if (status && status !== "in_progress") router.replace(`/workouts/${workoutId}/summary`);
  }, [status, workoutId, router]);

  if (workout.isPending) {
    return <div className="flex h-dvh items-center justify-center text-neutral-500">Loading…</div>;
  }
  if (workout.isError) {
    return (
      <main className="mx-auto flex h-dvh max-w-lg flex-col justify-center gap-4 px-6">
        <ErrorBlock error={workout.error} />
        <Link href="/dashboard" className={buttonClasses({ variant: "secondary", size: "lg" })}>
          Back to dashboard
        </Link>
      </main>
    );
  }
  if (workout.data.status !== "in_progress") return null;

  return <LiveScreen workout={workout.data} receivedAt={workout.dataUpdatedAt} />;
}

function LiveScreen({ workout, receivedAt }: { workout: WorkoutDetailDto; receivedAt: number }) {
  const router = useRouter();
  const logSet = useLogSet(workout.id);
  const undo = useUndoSet(workout.id);
  const abandon = useAbandonWorkout(workout.id);
  const { soundEnabled, hapticsEnabled, wakeLockEnabled, confirmDialog, openConfirm, closeConfirm } =
    useLiveWorkoutStore();

  useWakeLock(wakeLockEnabled);

  const { secondsLeft, phase, isOver } = useCountdown({
    startedAt: workout.startedAt,
    timeCapSeconds: workout.timeCapSeconds,
    serverNow: workout.serverNow,
    receivedAt,
  });

  const finishHref = `/workouts/${workout.id}/finish`;
  const feedback = { sound: soundEnabled, haptics: hapticsEnabled };

  // Cue phase changes (not the phase we loaded into), and move on when time is up.
  const lastPhase = useRef<CountdownPhase | null>(null);
  useEffect(() => {
    const previous = lastPhase.current;
    lastPhase.current = phase;
    if (previous === phase) return;

    if (phase === "over") {
      if (previous !== null) cue("time", feedback);
      const id = window.setTimeout(
        () => router.replace(finishHref),
        previous === null ? 0 : TIME_UP_DELAY_MS,
      );
      return () => window.clearTimeout(id);
    }
    if (previous !== null && (phase === "warning" || phase === "final")) cue(phase, feedback);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fire on phase change only
  }, [phase]);

  const next = nextMovement(workout.totalReps);
  const hasLiveSet = workout.events.some((e) => !e.voidedAt);
  const error = logSet.error ?? undo.error;

  const onTap = () => {
    if (isOver) return;
    logSet.reset();
    undo.reset();
    logSet.mutate({ afterTotalReps: workout.totalReps });
    cue(next.index === ROUND.length - 1 ? "round" : "tap", feedback);
  };

  const onUndo = () => {
    logSet.reset();
    undo.reset();
    undo.mutate({ afterTotalReps: workout.totalReps });
    cue("tap", { sound: false, haptics: hapticsEnabled });
  };

  return (
    <main className="no-callout mx-auto flex h-dvh max-w-2xl flex-col px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onUndo}
          disabled={!hasLiveSet || isOver}
          className="rounded-xl px-4 py-2 text-sm font-semibold text-neutral-400 active:bg-neutral-800 disabled:opacity-30"
        >
          ↶ Undo
        </button>
        <span className="text-sm font-semibold uppercase tracking-wider text-neutral-500">
          {workout.scaling === "rx" ? "Rx" : "Scaled"}
        </span>
        <button
          type="button"
          onClick={() => openConfirm("finish")}
          className="rounded-xl px-4 py-2 text-sm font-semibold text-neutral-400 active:bg-neutral-800"
        >
          End
        </button>
      </div>

      <div className="flex flex-col items-center py-2">
        <Countdown secondsLeft={secondsLeft} phase={phase} className="text-[22vw] md:text-9xl" />
        <div className="mt-2 flex items-center gap-4 text-xl text-neutral-300">
          <span>
            Round <span className="font-mono font-black text-neutral-50">{next.round}</span>
          </span>
          <span className="text-neutral-600">·</span>
          <ScoreBadge totalReps={workout.totalReps} size="sm" />
        </div>
      </div>

      {error ? (
        <p className="mb-2 rounded-xl bg-red-950/70 px-4 py-2 text-center text-red-200" role="alert">
          {error.message}
        </p>
      ) : null}

      {isOver ? (
        <div className="flex min-h-[60dvh] flex-1 flex-col items-center justify-center rounded-[2rem] bg-red-600 text-center">
          <span className="text-[20vw] font-black leading-none md:text-9xl">TIME!</span>
        </div>
      ) : (
        <TapButton next={next} onTap={onTap} className="min-h-[60dvh] flex-1" />
      )}

      <ConfirmDialog
        open={confirmDialog === "finish"}
        onOpenChange={(open) => (open ? openConfirm("finish") : closeConfirm())}
        title="End the workout?"
        description="You'll enter any partial reps next, then your score is saved."
        confirmLabel="End"
        cancelLabel="Keep going"
        secondaryAction={{ label: "Abandon this attempt instead", onClick: () => openConfirm("abandon") }}
        onConfirm={() => {
          closeConfirm();
          router.push(finishHref);
        }}
      />
      <ConfirmDialog
        open={confirmDialog === "abandon"}
        onOpenChange={(open) => (open ? openConfirm("abandon") : closeConfirm())}
        title="Abandon this attempt?"
        description="It stays in your history but never counts toward PRs."
        confirmLabel="Abandon"
        destructive
        pending={abandon.isPending}
        onConfirm={() =>
          abandon.mutate(undefined, {
            onSuccess: () => {
              closeConfirm();
              router.replace(`/workouts/${workout.id}/summary`);
            },
          })
        }
      />
    </main>
  );
}
