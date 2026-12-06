"use client";

import { useIsMutating } from "@tanstack/react-query";
import { CircleSlash, CloudOff, RotateCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ButtonLink, textLinkClass } from "@/components/button";
import { cardClass, LevelTag } from "@/components/dashboard/tile";
import { PillHeading } from "@/components/pill-heading";
import { useSaveStatus } from "@/hooks/use-save-status";
import { useWorkout } from "@/hooks/use-workout";
import { useWorkoutStats } from "@/hooks/use-workout-stats";
import { ApiError } from "@/lib/api/client";
import { formatScore, toScore } from "@/lib/cindy";
import { formatDay, formatTime } from "@/lib/dates";
import { mutationKeys } from "@/lib/query/keys";
import { cn } from "@/lib/utils";
import { LEVEL_LABEL } from "@/lib/workout-labels";
import { summarizeWorkout } from "@/lib/workout-summary";
import { AbandonedCard, BestScoreCard } from "./best-score-card";
import { CountedCard, NoteCard, PerRoundCard, RoundTimesCard, TimeCard, TotalRepsCard } from "./summary-cards";

/**
 * After a workout: the score, how it compares with the best, and the summary
 * (reps per movement, time, round times, camera vs. hand, the note). One
 * screen for what were going to be Review and Summary.
 *
 * Right after the workout (`justFinished`) it's titled "Check your reps";
 * opened later from the dashboard or history, "Your workout".
 */
export function SummaryScreen({ workoutId, justFinished }: { workoutId: string; justFinished: boolean }) {
  const router = useRouter();
  const { workout, isPending, error, refetch } = useWorkout(workoutId);
  const stats = useWorkoutStats();
  const { online } = useSaveStatus(workoutId);
  // Finish early offline (or "See your score now" before the finish is sent)
  // lands here while the workout is still running on the server.
  const finishing = useIsMutating({ mutationKey: mutationKeys.workoutStatus(workoutId) }) > 0;
  // One "now" per visit, for "Today" / "Yesterday".
  const [now] = useState(() => new Date());

  const status = workout?.status;
  useEffect(() => {
    if (status === "setup") router.replace("/start");
    else if (status === "in_progress" && !finishing) router.replace(`/workouts/${workoutId}/live`);
  }, [status, finishing, router, workoutId]);

  if (isPending) return <SummarySkeleton />;
  if (!workout) {
    const missing = error instanceof ApiError && error.code === "not_found";
    return (
      <main className="px-6 py-16 text-center">
        <p className="text-xl font-bold text-ink-strong">{missing ? "We couldn't find this workout." : "Couldn't load your workout."}</p>
        <div className="mt-5 flex flex-col items-center gap-2">
          {missing ? null : (
            <button
              type="button"
              onClick={() => void refetch()}
              className="flex h-12 items-center gap-2 rounded-full bg-accent px-6 text-base font-bold text-ink-strong active:bg-accent-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
            >
              <RotateCw size={18} strokeWidth={2.25} aria-hidden />
              Try again
            </button>
          )}
          <Link href="/dashboard" className={textLinkClass("paper")}>
            Go to the dashboard
          </Link>
        </div>
      </main>
    );
  }
  if (workout.status === "setup" || (workout.status === "in_progress" && !finishing)) return <SummarySkeleton />;

  const abandoned = workout.status === "abandoned";
  const saved = workout.status === "completed";
  const { rounds, extraReps } = toScore(workout.totalReps);
  const summary = summarizeWorkout(workout);
  const when = workout.startedAt ?? workout.createdAt;
  const level = LEVEL_LABEL[workout.scaling];

  return (
    <main className="pb-10">
      <PillHeading as="h1" className="mt-6">
        {justFinished ? "Check your reps" : "Your workout"}
      </PillHeading>
      <p className="flex flex-wrap items-center gap-2.5 px-5 pt-4 text-[15px] text-muted">
        <LevelTag>{level}</LevelTag>
        {abandoned ? <LevelTag className="bg-night text-surface">Abandoned</LevelTag> : null}
        <span>
          {formatDay(when, now)} · {formatTime(when)}
        </span>
      </p>

      {/* Always in the page, so screen readers hear the message change. */}
      <div role="status">
        {finishing && !saved ? (
          <p className="mx-4 mt-4 flex items-center gap-2.5 rounded-2xl bg-sunken px-4 py-3 text-[15px] text-ink">
            {online ? null : <CloudOff size={18} aria-hidden className="shrink-0" />}
            {online ? "Saving your workout…" : "You're offline. Your workout is saved when you're back online."}
          </p>
        ) : null}
      </div>

      <section aria-label="Score" className="flex items-end justify-between gap-3 px-5 pb-4 pt-[18px]">
        <span className="pb-[30px] text-[22px] font-medium text-ink">Score:</span>
        <p className="text-right">
          <span className="sr-only">
            {rounds} {rounds === 1 ? "round" : "rounds"} and {extraReps} {extraReps === 1 ? "rep" : "reps"}
          </span>
          <span aria-hidden className="block text-[84px] font-bold leading-[0.9] tracking-[-0.045em] tabular-nums text-ink-strong max-[380px]:text-[72px]">
            {formatScore(workout.totalReps)}
          </span>
          <span aria-hidden className="mt-2 block text-[15px] text-muted">
            {rounds} {rounds === 1 ? "round" : "rounds"} · {extraReps} {extraReps === 1 ? "rep" : "reps"}
          </span>
        </p>
      </section>
      <div aria-hidden className="mx-5 h-[3px] rounded-sm bg-night" />

      <div className="px-4 pt-4">
        {abandoned ? (
          <AbandonedCard />
        ) : workout.totalReps === 0 ? null : stats.data ? (
          <BestScoreCard workout={workout} stats={stats.data} justFinished={justFinished} saved={saved} />
        ) : stats.isPending ? (
          <div aria-hidden className="h-[92px] rounded-3xl bg-sunken motion-safe:animate-pulse" />
        ) : null}
      </div>

      {workout.totalReps === 0 ? (
        <div className={cardClass("mx-4 mt-5 items-center border border-line bg-surface px-[22px] py-8 text-center")}>
          <span aria-hidden className="grid size-16 place-items-center rounded-full bg-sunken text-muted">
            <CircleSlash size={30} strokeWidth={2} />
          </span>
          <h2 className="mt-4 text-[22px] font-bold text-ink-strong">No reps were counted</h2>
          <p className="mt-2 text-[15px] leading-normal text-muted">
            Next time, make sure your whole body is in the picture before you start.
          </p>
        </div>
      ) : (
        <>
          <SectionHeading>Summary</SectionHeading>
          <div className="grid grid-cols-2 gap-3 px-4">
            <TotalRepsCard totalReps={workout.totalReps} summary={summary} />
            <TimeCard summary={summary} abandoned={abandoned} timeCapSeconds={workout.timeCapSeconds} />
            <PerRoundCard splits={summary.splits} />
            {summary.splits.length > 0 ? <RoundTimesCard summary={summary} /> : null}
            <CountedCard summary={summary} />
            {workout.notes ? <NoteCard note={workout.notes} /> : null}
          </div>
        </>
      )}

      {/*
        Later: "Your reps", the rep-by-rep list. Set aside for v1, where we only
        count reps. The approved design (docs/mockups/check-your-reps.html):
        a "Your reps" heading; filter chips All · To check · By hand · Removed
        that stick to the top; reps grouped by round (newest round open, older
        rounds folded to one line each) and by movement; each row with its
        number, time into the workout, Camera/Hand and a "Check this one" tag
        for low camera confidence; Remove behind a confirm sheet (removing is
        permanent: the server voids reps and can't bring them back), refused
        at once with "Removing it would break the round order" when a later
        rep depends on it. Data: workout.reps; useVoidRep(id) with
        reason "review".
      */}

      <div className="px-5 pt-7">
        <div aria-hidden className="h-[3px] rounded-sm bg-night" />
        <ButtonLink href="/dashboard" variant="primary" on="paper" className="mt-6">
          Done
        </ButtonLink>
        <p className="mt-3.5 text-center text-[13px] text-muted">{saved ? "Saved. Done takes you back home." : "Done takes you back home."}</p>
      </div>
    </main>
  );
}

/** Small section title with a hairline, a quieter sibling of the pill heading. */
function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-5 pb-3.5 pt-8">
      <h2 className="whitespace-nowrap text-[22px] font-bold tracking-[-0.02em] text-ink-strong">{children}</h2>
      <span aria-hidden className="h-0.5 flex-1 bg-line" />
    </div>
  );
}

/** Blocks shaped like the score and cards while the workout loads. */
function SummarySkeleton() {
  const block = "rounded-3xl bg-sunken motion-safe:animate-pulse";
  return (
    <main aria-busy="true" aria-label="Loading your workout" className="pb-10">
      <div className="mt-6 h-[60px] w-[230px] rounded-r-full bg-sunken" />
      <div className="flex justify-end px-5 pt-6">
        <div className="h-[76px] w-[200px] rounded-2xl bg-sunken" />
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 pt-8">
        <div className={cn(block, "col-span-2 h-[92px]")} />
        <div className={cn(block, "col-span-2 h-[170px]")} />
        <div className={cn(block, "h-[118px]")} />
        <div className={cn(block, "h-[118px]")} />
      </div>
    </main>
  );
}
