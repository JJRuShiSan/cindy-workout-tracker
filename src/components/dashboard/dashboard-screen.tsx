"use client";

import { LockKeyhole, RotateCw } from "lucide-react";
import { useState } from "react";
import { PillHeading } from "@/components/pill-heading";
import { useSessionUser } from "@/hooks/use-session-user";
import { useWorkouts } from "@/hooks/use-workouts";
import { useWorkoutStats } from "@/hooks/use-workout-stats";
import { findOpenWorkout, RECENT_WORKOUT_LIMIT } from "@/lib/dashboard";
import { formatLongDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { BestScoreTile } from "./best-score-tile";
import { HistoryTile } from "./history-tile";
import { LastWorkoutTile } from "./last-workout-tile";
import { OpenWorkoutTile } from "./open-workout-tile";
import { StartTile } from "./start-tile";
import { cardClass } from "./tile";

/**
 * The dashboard: a board of large tiles, action first. A workout that is
 * still open takes the Start tile's place, so the rest never moves. Brand-new
 * users get Start plus setup tips; nothing about scores they don't have yet.
 */
export function DashboardScreen() {
  const user = useSessionUser();
  const workouts = useWorkouts({ limit: RECENT_WORKOUT_LIMIT });
  const stats = useWorkoutStats();
  // One "now" per visit, for "Today" / "Yesterday" labels and the date line.
  const [now] = useState(() => new Date());

  const loading = user.isPending || workouts.isPending || stats.isPending;
  // If the list fails we can't tell whether a workout is open; Start still
  // works, and the server refuses a second open workout.
  const openWorkout = findOpenWorkout(workouts.data ?? []);
  const firstTime = stats.data?.completedCount === 0;
  const last = stats.data?.trend.at(-1);

  return (
    <main className="pb-10">
      <PillHeading as="h1" className="mt-6">
        Dashboard
      </PillHeading>

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <p className="px-5 pt-4 text-[17px] text-ink">
            <b className="font-bold">{user.data?.displayName ? `Hi, ${user.data.displayName}.` : "Hi there."}</b>
            <span className="mt-0.5 block text-[15px] font-light text-muted">
              {firstTime ? "Ready for your first Cindy?" : formatLongDate(now)}
            </span>
          </p>

          <div className="grid grid-cols-2 gap-3.5 px-4 pt-5">
            {openWorkout ? <OpenWorkoutTile workout={openWorkout} /> : <StartTile firstTime={firstTime} />}

            {stats.isError ? (
              <div role="alert" className={cardClass("col-span-2 border-2 border-danger bg-danger-tint")}>
                <p className="text-[17px] font-bold text-ink-strong">Couldn&apos;t load your scores.</p>
                <p className="mt-1 text-[15px] text-muted">Check your connection and try again.</p>
                <button
                  type="button"
                  onClick={() => void stats.refetch()}
                  disabled={stats.isFetching}
                  className="mt-3.5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-surface text-[17px] font-bold text-ink-strong ring-2 ring-inset ring-accent active:bg-sunken disabled:opacity-60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ink-strong"
                >
                  <RotateCw size={20} strokeWidth={2.25} aria-hidden className={cn(stats.isFetching && "motion-safe:animate-spin")} />
                  Try again
                </button>
              </div>
            ) : firstTime ? (
              <FirstTimeTips />
            ) : stats.data ? (
              <>
                {last ? <LastWorkoutTile last={last} best={stats.data.prs[last.scaling]} now={now} /> : null}
                <BestScoreTile level="rx" best={stats.data.prs.rx} now={now} />
                <BestScoreTile level="scaled" best={stats.data.prs.scaled} now={now} />
                <HistoryTile completedCount={stats.data.completedCount} />
              </>
            ) : null}

            <p className="col-span-2 flex items-start gap-2.5 px-1 pt-2 text-[13px] leading-normal text-muted">
              <LockKeyhole size={18} aria-hidden className="shrink-0" />
              Video never leaves your phone. Only your rep counts are saved.
            </p>
          </div>
        </>
      )}
    </main>
  );
}

/** Setup tips for someone who hasn't done a Cindy yet. A card, not a button. */
function FirstTimeTips() {
  const tips = [
    "Prop your phone 2 to 3 metres away, side-on to you.",
    "Check that your whole body, from the bar to your feet, is in the picture.",
    "We count every rep for you. Video stays on this phone.",
  ];
  return (
    <section aria-labelledby="tips-title" className={cardClass("col-span-2 bg-sunken")}>
      <h2 id="tips-title" className="text-[17px] font-bold text-ink-strong">
        Before you start
      </h2>
      <ol className="mt-3 grid gap-3">
        {tips.map((tip, i) => (
          <li key={tip} className="flex gap-3 text-[15px] leading-snug text-ink">
            <span aria-hidden className="grid size-[26px] shrink-0 place-items-center rounded-full bg-night text-[13px] font-bold text-surface">
              {i + 1}
            </span>
            {tip}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Grey blocks shaped like the greeting and tiles while the first load runs. */
function DashboardSkeleton() {
  const block = "rounded-3xl bg-sunken motion-safe:animate-pulse";
  return (
    <div aria-busy="true" aria-label="Loading your dashboard">
      <div className="space-y-2 px-5 pt-4">
        <div className="h-[18px] w-[120px] rounded-lg bg-line" />
        <div className="h-3.5 w-40 rounded-lg bg-line" />
      </div>
      <div className="grid grid-cols-2 gap-3.5 px-4 pt-5">
        <div className={cn(block, "col-span-2 h-[206px]")} />
        <div className={cn(block, "col-span-2 h-[212px]")} />
        <div className={cn(block, "h-[168px]")} />
        <div className={cn(block, "h-[168px]")} />
      </div>
    </div>
  );
}
