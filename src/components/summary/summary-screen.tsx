"use client";

import { useIsMutating } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { pillButtonClass } from "@/components/pill-button";
import { RoundsLines, ScoreCardBody, scoreCardClass, ScreenHeader, SectionTitle } from "@/components/screen-parts";
import { useSaveStatus } from "@/hooks/use-save-status";
import { useWorkout } from "@/hooks/use-workout";
import { useWorkoutStats } from "@/hooks/use-workout-stats";
import { ApiError } from "@/lib/api/client";
import { MOVEMENTS, toScore } from "@/lib/cindy";
import { nextRoundProgress, scoreWords } from "@/lib/home";
import { mutationKeys } from "@/lib/query/keys";
import { cn, formatClock } from "@/lib/utils";
import { MOVE_NAME } from "@/lib/workout-labels";
import { roundTimes, summarizeWorkout } from "@/lib/workout-summary";
import { ProgressChart } from "./progress-chart";

/**
 * After a workout, or opened from Home (docs/design/summary.png): the rounds
 * and how long it took, reps per move, time per round, progress over time,
 * and Back. Measurements follow the Figma frame (402 px wide).
 */
export function SummaryScreen({ workoutId }: { workoutId: string }) {
  const router = useRouter();
  const { workout, isPending, error, refetch } = useWorkout(workoutId);
  const stats = useWorkoutStats();
  const { online } = useSaveStatus(workoutId);
  // Finish early offline (or "See your score now" before the finish is sent)
  // lands here while the workout is still running on the server.
  const finishing = useIsMutating({ mutationKey: mutationKeys.workoutStatus(workoutId) }) > 0;

  const status = workout?.status;
  useEffect(() => {
    if (status === "setup") router.replace("/start");
    else if (status === "in_progress" && !finishing) router.replace(`/workouts/${workoutId}/live`);
  }, [status, finishing, router, workoutId]);

  if (isPending) return <SummarySkeleton />;
  if (!workout) {
    const missing = error instanceof ApiError && error.code === "not_found";
    return (
      <Shell>
        <p className="mt-10 text-center text-h2 text-text">
          {missing ? "We couldn't find this workout." : "Couldn't load your workout."}
        </p>
        {missing ? null : (
          <button type="button" onClick={() => void refetch()} className={pillButtonClass("primary", "mt-6 w-[233px]")}>
            Try again
          </button>
        )}
        <BackLink />
      </Shell>
    );
  }
  if (workout.status === "setup" || (workout.status === "in_progress" && !finishing)) return <SummarySkeleton />;

  const abandoned = workout.status === "abandoned";
  const saved = workout.status === "completed";
  const summary = summarizeWorkout(workout);
  const times = roundTimes(summary.splits);
  // null while the finish is still being sent (e.g. offline): no end time yet.
  const duration = summary.durationSeconds;

  return (
    <Shell>
      {/* Always in the page, so screen readers hear the message change. */}
      <div role="status">
        {finishing && !saved ? (
          <p className="mt-3 rounded-md bg-surface px-4 py-2 text-body text-text">
            {online ? "Saving your workout…" : "You're offline. Your workout is saved when you're back online."}
          </p>
        ) : null}
      </div>
      {workout.totalReps === 0 && saved ? (
        <p className="mt-3 rounded-md bg-surface px-4 py-2 text-body text-text">
          No reps were counted. Next time, get your whole body in the picture before you start.
        </p>
      ) : null}
      {abandoned ? (
        <p className="mt-3 rounded-md bg-surface px-4 py-2 text-body text-text">Abandoned: this one doesn&apos;t count towards your best.</p>
      ) : null}

      <section aria-label="Score" className={cn(scoreCardClass, "mt-4")}>
        <span className="sr-only">
          You did {scoreWords(workout.totalReps)}
          {duration === null ? "" : ` in ${formatClock(duration)}`}.
        </span>
        <ScoreCardBody
          hidden
          lead="You did"
          rounds={<RoundsLines rounds={toScore(workout.totalReps).rounds} />}
          footer={duration === null ? "Saving…" : `for ${formatClock(duration)}`}
          fraction={nextRoundProgress(workout.totalReps)}
        />
      </section>

      <SectionTitle id="reps-title">Your reps</SectionTitle>
      <section aria-labelledby="reps-title">
        <ul className="grid h-[91px] grid-cols-3 rounded-md bg-surface px-[10px] pt-[14px] text-center">
          {MOVEMENTS.map((m) => (
            <li key={m}>
              <span className="block text-display text-accent tabular-nums">{summary.byMovement[m]}</span>
              <span className="mt-[9px] block text-body text-text">{MOVE_NAME[m]}</span>
            </li>
          ))}
        </ul>
      </section>

      <SectionTitle id="round-time-title">Average Time per Round</SectionTitle>
      <section aria-labelledby="round-time-title" className="flex min-h-[91px] items-center rounded-md bg-surface py-2 pr-3 text-text">
        {times ? (
          <>
            <p className="w-[140px] shrink-0 text-center text-display text-accent tabular-nums max-[380px]:w-[100px]">
              <span className="sr-only">Average </span>
              {formatClock(times.average)}
            </p>
            <div className="min-w-0 text-body leading-[30px]">
              {times.fastest && times.slowest ? (
                <>
                  <p>
                    Fastest: Round {times.fastest.round} - {formatClock(times.fastest.seconds)}
                  </p>
                  <p>
                    Slowest: Round {times.slowest.round} - {formatClock(times.slowest.seconds)}
                  </p>
                </>
              ) : (
                <p>
                  {summary.splits.length === 1 ? "One round finished" : "Every round took the same time"}
                </p>
              )}
            </div>
          </>
        ) : (
          <p className="w-full px-5 text-center text-body">Finish a full round to see round times.</p>
        )}
      </section>

      <SectionTitle id="progress-title">Your Progress Over Time</SectionTitle>
      <section aria-labelledby="progress-title">
        {stats.data ? (
          <ProgressChart trend={stats.data.trend.filter((p) => p.scaling === workout.scaling)} />
        ) : stats.isError ? (
          <p className="flex h-[138px] items-center justify-center rounded-md bg-surface text-body text-text">
            Couldn&apos;t load your progress.
          </p>
        ) : (
          <div aria-hidden className="h-[138px] rounded-md bg-surface motion-safe:animate-pulse" />
        )}
      </section>

      <BackLink />
    </Shell>
  );
}

function BackLink() {
  return (
    <Link href="/dashboard" className={pillButtonClass("primary", "mt-[30px] w-[233px]")}>
      Back
    </Link>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="px-6 pb-[max(24px,env(safe-area-inset-bottom))]">
      <ScreenHeader title="Summary">
        How was your last <span className="text-accent">Cindy</span>?
      </ScreenHeader>
      {children}
    </main>
  );
}

/** Blocks shaped like the cards while the workout loads. */
function SummarySkeleton() {
  const block = "rounded-md bg-surface motion-safe:animate-pulse";
  return (
    <main aria-busy="true" aria-label="Loading your workout" className="px-6">
      <div className="h-[98px]" />
      <div className={cn(block, "h-[181px]")} />
      <div className={cn(block, "mt-[76px] h-[91px]")} />
      <div className={cn(block, "mt-[76px] h-[91px]")} />
    </main>
  );
}
