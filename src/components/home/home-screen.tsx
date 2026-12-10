"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { Play } from "@/components/icons";
import { useWorkouts } from "@/hooks/use-workouts";
import { useWorkoutStats } from "@/hooks/use-workout-stats";
import { TIME_CAP_SECONDS, toScore } from "@/lib/cindy";
import { findOpenWorkout, RECENT_WORKOUT_LIMIT } from "@/lib/dashboard";
import { formatShortDate, formatTime } from "@/lib/dates";
import { HOME_HISTORY_LIMIT, isPastCap, nextRoundProgress, overallBest, repsRemainingText, roundsText, scoreWords } from "@/lib/home";
import { cn } from "@/lib/utils";
import type { PersonalRecordDto, WorkoutDto } from "@/types/api";
import { ProgressRing } from "./progress-ring";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const pressable = "transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100";

/**
 * Home (docs/design/home.png): greeting, best score, Do Cindy, then every
 * finished workout. Measurements follow the Figma frame (402 px wide).
 */
export function HomeScreen() {
  // Finished workouts, one more than shown to know whether there are older ones.
  const history = useWorkouts({ status: "completed", limit: HOME_HISTORY_LIMIT + 1 });
  // The newest few, for an open workout (same query as the start screen).
  const recent = useWorkouts({ limit: RECENT_WORKOUT_LIMIT });
  const stats = useWorkoutStats();
  // One "now" per visit, for the year in dates and whether an open workout's time is up.
  const [now] = useState(() => new Date());

  const firstTime = stats.data?.completedCount === 0;
  const open = findOpenWorkout(recent.data ?? []);

  return (
    <main className="px-6 pb-6">
      <header className="flex items-start justify-between pt-7">
        <div className="pl-3">
          <h1 className="text-h1 leading-[30px] text-text">{stats.isPending ? "Welcome!" : firstTime ? "Welcome!" : "Welcome Back!"}</h1>
          <p className="text-body text-text">
            Ready for {firstTime ? "your first" : "the next"} <span className="text-accent">Cindy</span>?
          </p>
        </div>
        <LogoMark size="md" className="size-12" />
      </header>

      <div className="mt-[37px]">
        {stats.isPending ? (
          <Skeleton className="h-[181px]" />
        ) : stats.isError ? (
          <LoadError what="your best score" onRetry={() => void stats.refetch()} busy={stats.isFetching} className="h-[181px]" />
        ) : (
          <BestCard best={overallBest(stats.data.prs)} />
        )}
      </div>

      <SectionTitle id="do-cindy-title">Do Cindy</SectionTitle>
      <DoCindyButton open={open} now={now} />

      <SectionTitle id="history-title">History</SectionTitle>
      <section aria-labelledby="history-title">
        <HistoryList workouts={history} now={now} />
      </section>
    </main>
  );
}

function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="flex h-[76px] items-center pt-[3px] text-h1 text-text">
      {children}
    </h2>
  );
}

/** The best score (either level) with the ring showing the unfinished round. Opens that workout's summary. */
function BestCard({ best }: { best: PersonalRecordDto | null }) {
  const body = (rounds: ReactNode, footer: string, fraction: number) => (
    <>
      <span className="min-w-0 flex-1 pt-1">
        <span className="block text-body">Your Best</span>
        <span className="mt-[9px] block text-display">{rounds}</span>
        <span className="mt-4 block text-body">{footer}</span>
      </span>
      <ProgressRing fraction={fraction} className="relative mr-[23px] shrink-0 text-accent max-[360px]:mr-3" />
    </>
  );
  const box = "flex min-h-[181px] items-start gap-2 rounded-md bg-accent-tint pb-5 pl-5 pt-5 text-text";

  if (!best) {
    return <div className={box}>{body(<>No score<br />yet</>, "Do your first Cindy", 0)}</div>;
  }
  const { rounds } = toScore(best.totalReps);
  return (
    <Link
      href={`/workouts/${best.workoutId}/summary`}
      aria-label={`Your best: ${scoreWords(best.totalReps)}. See the summary.`}
      className={cn(box, pressable, focusRing)}
    >
      {body(
        <>
          {rounds}
          <br />
          {rounds === 1 ? "round" : "rounds"}
        </>,
        "See Summary",
        nextRoundProgress(best.totalReps),
      )}
    </Link>
  );
}

/** Starts a Cindy, or goes back to one that is still open. */
function DoCindyButton({ open, now }: { open: WorkoutDto | null; now: Date }) {
  const href = !open ? "/start" : open.status === "setup" ? "/start" : `/workouts/${open.id}/live`;
  const label = !open
    ? `${TIME_CAP_SECONDS / 60}-Minute Timer Starts`
    : open.status === "setup"
      ? "Finish your camera setup"
      : isPastCap(open, now.getTime())
        ? "Time's up: see your score"
        : "Workout in progress: resume";
  return (
    <Link
      href={href}
      aria-labelledby="do-cindy-title do-cindy-label"
      className={cn("flex h-[91px] items-center rounded-md bg-surface pl-[29px] pr-5 text-text", pressable, focusRing)}
    >
      <Play size={76} className="-mt-0.5 shrink-0 text-accent" />
      <span id="do-cindy-label" className="-mt-0.5 ml-[19px] text-body">
        {label}
      </span>
    </Link>
  );
}

function HistoryList({ workouts, now }: { workouts: ReturnType<typeof useWorkouts>; now: Date }) {
  if (workouts.isPending) {
    return (
      <div className="flex flex-col gap-[22px]">
        <Skeleton className="h-[91px]" />
        <Skeleton className="h-[91px]" />
      </div>
    );
  }
  if (workouts.isError) {
    return <LoadError what="your history" onRetry={() => void workouts.refetch()} busy={workouts.isFetching} className="h-[91px]" />;
  }
  const more = workouts.data.length > HOME_HISTORY_LIMIT;
  const list = workouts.data.slice(0, HOME_HISTORY_LIMIT);
  if (list.length === 0) {
    return <p className="text-body text-secondary">Your finished workouts show up here.</p>;
  }
  return (
    <>
      <ul className="flex flex-col gap-[22px]">
        {list.map((w) => (
          <li key={w.id}>
            <HistoryCard workout={w} now={now} />
          </li>
        ))}
      </ul>
      {more ? <p className="mt-4 text-center text-caption text-secondary">Showing your latest {HOME_HISTORY_LIMIT} workouts</p> : null}
    </>
  );
}

/** One finished workout: day and time on the left, rounds and the reps left to the next round on the right. */
function HistoryCard({ workout, now }: { workout: WorkoutDto; now: Date }) {
  const date = workout.startedAt ?? workout.createdAt;
  const remaining = repsRemainingText(workout.totalReps);
  return (
    <Link
      href={`/workouts/${workout.id}/summary`}
      className={cn("flex min-h-[91px] items-start justify-between gap-2 rounded-md bg-surface pb-1 pl-[19px] pr-4 text-text", pressable, focusRing)}
    >
      <span className="flex shrink-0 flex-col whitespace-nowrap pt-[21px]">
        <span className="text-h2">{formatShortDate(date, now)}</span>
        <span className="text-caption leading-6">{formatTime(date)}</span>
      </span>
      <span className="sr-only">, {scoreWords(workout.totalReps)}</span>
      <span aria-hidden className="flex min-w-0 flex-col items-end pt-[15px] text-right">
        <span className="flex h-9 min-w-[122px] items-center justify-center rounded-md bg-accent-tint px-2 text-h2 text-accent">
          {roundsText(workout.totalReps)}
        </span>
        <span className="mt-1.5 text-caption leading-6">{remaining}</span>
      </span>
    </Link>
  );
}

function Skeleton({ className }: { className: string }) {
  return <div aria-hidden className={cn("rounded-md bg-surface motion-safe:animate-pulse", className)} />;
}

function LoadError({ what, onRetry, busy, className }: { what: string; onRetry: () => void; busy: boolean; className?: string }) {
  return (
    <div role="alert" className={cn("flex flex-col items-start justify-center gap-2 rounded-md bg-surface px-5", className)}>
      <p className="text-body text-text">Couldn&apos;t load {what}.</p>
      <button
        type="button"
        onClick={onRetry}
        disabled={busy}
        className={cn("min-h-11 text-body text-accent underline underline-offset-2 disabled:text-secondary", focusRing)}
      >
        {busy ? "Trying…" : "Try again"}
      </button>
    </div>
  );
}
