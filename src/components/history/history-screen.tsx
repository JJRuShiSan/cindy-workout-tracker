"use client";

import { CalendarDays, ChevronRight, Play, RotateCw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ButtonLink } from "@/components/button";
import { cardClass, Eyebrow } from "@/components/dashboard/tile";
import { PillHeading } from "@/components/pill-heading";
import { useWorkouts } from "@/hooks/use-workouts";
import { useWorkoutStats } from "@/hooks/use-workout-stats";
import { formatScore } from "@/lib/cindy";
import { findOpenWorkout } from "@/lib/dashboard";
import { formatDay, formatTime } from "@/lib/dates";
import { bestIdsFrom, groupByMonth, HISTORY_LIMIT, historyItems, workoutDate } from "@/lib/history";
import { cn } from "@/lib/utils";
import { LEVEL_LABEL } from "@/lib/workout-labels";
import type { WorkoutDto, WorkoutScaling } from "@/types/api";
import { HistoryRow } from "./history-row";
import { ProgressChart } from "./progress-chart";

type LevelFilter = "all" | WorkoutScaling;
const FILTERS: { value: LevelFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "rx", label: LEVEL_LABEL.rx },
  { value: "scaled", label: LEVEL_LABEL.scaled },
];

/**
 * Every workout, newest first: a level filter, a progress chart, an open
 * workout (Resume), then finished workouts by month. Abandoned ones are
 * hidden unless asked for. Each card opens that workout's summary.
 */
export function HistoryScreen() {
  // One more than shown, to know whether there are older ones.
  const workouts = useWorkouts({ limit: HISTORY_LIMIT + 1 });
  const stats = useWorkoutStats();
  const [level, setLevel] = useState<LevelFilter>("all");
  const [showAbandoned, setShowAbandoned] = useState(false);
  // One "now" per visit, for "Today" / "Yesterday".
  const [now] = useState(() => new Date());

  if (workouts.isPending) return <HistorySkeleton />;
  if (!workouts.data) {
    return (
      <Shell>
        <div role="alert" className={cardClass("mx-4 mt-5 items-center border border-line bg-surface px-[22px] py-8 text-center")}>
          <span aria-hidden className="grid size-16 place-items-center rounded-full bg-danger-tint text-danger">
            <TriangleAlert size={30} strokeWidth={2} />
          </span>
          <h2 className="mt-4 text-[22px] font-bold text-ink-strong">Couldn&apos;t load your history</h2>
          <p className="mt-2 text-[15px] leading-normal text-muted">Check your connection, then try again. Your workouts are safe.</p>
          <button
            type="button"
            onClick={() => void workouts.refetch()}
            disabled={workouts.isFetching}
            className="mt-[22px] flex h-14 w-full items-center justify-center gap-2 rounded-full text-[17px] font-bold text-ink-strong ring-2 ring-inset ring-night active:bg-sunken disabled:opacity-60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent"
          >
            <RotateCw size={20} strokeWidth={2.25} aria-hidden className={cn(workouts.isFetching && "motion-safe:animate-spin")} />
            Try again
          </button>
        </div>
      </Shell>
    );
  }

  const complete = workouts.data.length <= HISTORY_LIMIT;
  const list = workouts.data.slice(0, HISTORY_LIMIT);
  const open = findOpenWorkout(list);
  const items = historyItems(list, bestIdsFrom(stats.data?.prs, list, complete), complete);

  if (items.length === 0 && !open) {
    return (
      <Shell>
        <div className={cardClass("mx-4 mt-5 items-center border border-line bg-surface px-[22px] py-8 text-center")}>
          <span aria-hidden className="grid size-16 place-items-center rounded-full bg-sunken text-muted">
            <CalendarDays size={30} strokeWidth={2} />
          </span>
          <h2 className="mt-4 text-[22px] font-bold text-ink-strong">No workouts yet</h2>
          <p className="mt-2 text-[15px] leading-normal text-muted">Your scores and progress show up here after your first Cindy.</p>
          <ButtonLink href="/start" variant="primary" on="paper" className="mt-[22px] h-14 text-[17px]">
            <Play size={16} fill="currentColor" strokeWidth={0} aria-hidden />
            Start Cindy
          </ButtonLink>
        </div>
      </Shell>
    );
  }

  const levels: WorkoutScaling[] = level === "all" ? ["rx", "scaled"] : [level];
  const atLevel = items.filter((i) => levels.includes(i.workout.scaling));
  const abandonedCount = atLevel.filter((i) => i.progress.kind === "abandoned").length;
  const shown = showAbandoned ? atLevel : atLevel.filter((i) => i.progress.kind !== "abandoned");
  const groups = groupByMonth(shown);
  const oldest = shown.at(-1);

  return (
    <Shell>
      <div role="group" aria-label="Show level" className="flex items-center justify-end gap-2.5 px-4 pt-3.5">
        <span aria-hidden className="text-sm font-medium text-muted">
          Show
        </span>
        <div className="flex rounded-full bg-sunken p-[3px]">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={level === f.value}
              onClick={() => setLevel(f.value)}
              className={cn(
                "h-11 whitespace-nowrap rounded-full px-3.5 text-[15px] max-[380px]:px-3",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
                level === f.value ? "bg-night font-bold text-surface" : "font-medium text-ink active:bg-line",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4 px-4 pt-4">
        {stats.data ? (
          <ProgressChart
            trend={stats.data.trend}
            prs={stats.data.prs}
            levels={levels}
            completedCount={stats.data.completedCount}
            now={now}
          />
        ) : stats.isPending ? (
          <div aria-hidden className="h-[300px] rounded-3xl bg-sunken motion-safe:animate-pulse" />
        ) : null}

        {open ? <OpenWorkoutCard workout={open} /> : null}
      </div>

      {groups.map((group) => (
        <section key={group.key} aria-labelledby={`month-${group.key}`}>
          <div className="flex items-center gap-3 px-5 pb-3 pt-7">
            <h2 id={`month-${group.key}`} className="whitespace-nowrap text-lg font-bold tracking-[-0.01em] text-ink-strong">
              {group.label}
            </h2>
            <span aria-hidden className="h-0.5 flex-1 bg-line" />
            <span className="whitespace-nowrap text-sm text-muted">
              {group.items.length} {group.items.length === 1 ? "workout" : "workouts"}
            </span>
          </div>
          <div className="flex flex-col gap-3.5 px-4">
            {group.items.map((item) => (
              <HistoryRow key={item.workout.id} item={item} now={now} />
            ))}
          </div>
        </section>
      ))}

      {/* The chart already says when nothing at this level is finished. */}
      {shown.length === 0 && (!stats.data || atLevel.length > 0) ? (
        <p className="px-4 pt-6 text-center text-[15px] text-muted">
          {atLevel.length > 0
            ? "Only abandoned workouts here. Use the switch below to see them."
            : `No ${level === "all" ? "" : `${LEVEL_LABEL[level]} `}workouts finished yet.`}
        </p>
      ) : null}

      {abandonedCount > 0 ? (
        <button
          type="button"
          role="switch"
          aria-checked={showAbandoned}
          aria-describedby="abandoned-hint"
          onClick={() => setShowAbandoned((on) => !on)}
          className="mx-4 mt-[22px] flex min-h-14 w-[calc(100%-2rem)] items-center gap-3 rounded-[18px] bg-sunken py-1.5 pl-4 pr-1.5 text-left active:bg-line focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent"
        >
          <span className="flex-1 text-[15px] text-ink">
            Show abandoned workouts
            <small id="abandoned-hint" className="mt-0.5 block text-[13px] text-muted">
              {abandonedCount} {showAbandoned ? "shown" : "hidden"} · never counted in your best
            </small>
          </span>
          <span aria-hidden className={cn("relative mr-1.5 h-8 w-[52px] shrink-0 rounded-full transition-colors", showAbandoned ? "bg-night" : "bg-muted")}>
            <span
              className={cn(
                "absolute top-[3px] size-[26px] rounded-full bg-surface transition-[left] motion-reduce:transition-none",
                showAbandoned ? "left-[23px]" : "left-[3px]",
              )}
            />
          </span>
        </button>
      ) : null}

      {oldest ? (
        <p className="px-5 pb-12 pt-[18px] text-center text-[13px] text-muted">
          {complete
            ? `That's everything · ${shown.length} ${shown.length === 1 ? "workout" : "workouts"} since ${formatDay(workoutDate(oldest.workout), now)}`
            : `Showing your latest ${HISTORY_LIMIT} workouts`}
        </p>
      ) : (
        <div className="pb-12" />
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main>
      <PillHeading as="h1" className="mt-6">
        History
      </PillHeading>
      {children}
    </main>
  );
}

/** The open workout, on top of the list: Resume (or Continue setup). Abandoning stays on the dashboard and live screens. */
function OpenWorkoutCard({ workout }: { workout: WorkoutDto }) {
  const inSetup = workout.status === "setup";
  const level = LEVEL_LABEL[workout.scaling];
  return (
    <section aria-label={inSetup ? "Workout not started yet" : "Workout in progress"} className="flex items-center gap-3 rounded-3xl border-2 border-night bg-night py-4 pl-[18px] pr-4">
      <div className="min-w-0">
        <Eyebrow className="text-accent-on-night">
          {inSetup ? null : <span aria-hidden className="size-2.5 rounded-full bg-accent-on-night motion-safe:animate-blink" />}
          {inSetup ? "Not started yet" : "In progress"}
        </Eyebrow>
        <p className="mt-1.5 text-[15px] text-night-muted">
          {level}
          {inSetup ? null : (
            <>
              {" "}
              · <b className="font-bold tabular-nums text-surface">{formatScore(workout.totalReps)}</b> so far
            </>
          )}
        </p>
        {workout.startedAt ? (
          <p className="mt-0.5 text-[15px] text-night-muted">
            Started <b className="font-bold text-surface">{formatTime(workout.startedAt)}</b>
          </p>
        ) : null}
      </div>
      <Link
        href={inSetup ? "/start" : `/workouts/${workout.id}/live`}
        className="ml-auto flex h-12 shrink-0 items-center gap-2 rounded-full bg-accent pl-4 pr-[18px] text-base font-bold text-ink-strong active:bg-accent-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night focus-visible:ring-offset-2 focus-visible:ring-offset-night"
      >
        {inSetup ? <ChevronRight size={18} strokeWidth={2.5} aria-hidden /> : <Play size={16} fill="currentColor" strokeWidth={0} aria-hidden />}
        {inSetup ? "Continue setup" : "Resume"}
      </Link>
    </section>
  );
}

/** Shapes of the filter, the chart and a few rows while the list loads. */
function HistorySkeleton() {
  const block = "bg-sunken motion-safe:animate-pulse";
  return (
    <main aria-busy="true" aria-label="Loading your history">
      <PillHeading as="h1" className="mt-6">
        History
      </PillHeading>
      <div className="flex justify-end px-4 pt-3.5">
        <div className={cn(block, "h-[50px] w-[250px] rounded-full")} />
      </div>
      <div className="px-4 pt-4">
        <div className={cn(block, "h-[300px] rounded-3xl")} />
      </div>
      <div className="px-5 pb-3 pt-7">
        <div className={cn(block, "h-[18px] w-[140px] rounded-lg")} />
      </div>
      <div className="flex flex-col gap-3.5 px-4 pb-12">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[88px] rounded-3xl border-2 border-line" />
        ))}
      </div>
    </main>
  );
}
