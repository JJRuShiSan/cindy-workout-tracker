"use client";

import { ChevronRight, Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { useCountdown } from "@/hooks/use-countdown";
import { useWorkout } from "@/hooks/use-workout";
import { formatScore, toScore } from "@/lib/cindy";
import { formatTime } from "@/lib/dates";
import { cn, formatClock } from "@/lib/utils";
import { LEVEL_LABEL } from "@/lib/workout-labels";
import type { WorkoutDto } from "@/types/api";
import { Eyebrow, cardClass } from "./tile";

const primaryClass =
  "mt-[18px] flex h-14 w-full items-center justify-center gap-2 rounded-full bg-accent text-[17px] font-bold text-ink-strong active:bg-accent-pressed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night focus-visible:ring-offset-2 focus-visible:ring-offset-night";
const quietClass =
  "mt-2 flex h-12 w-full items-center justify-center rounded-full text-[17px] font-medium text-surface ring-[1.5px] ring-inset ring-white/25 active:bg-white/10 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night";

/**
 * Takes the Start tile's place while a workout is open, in one of three
 * forms: camera setup not finished, running (live countdown), or time ran out
 * while the user was away. Abandoning always goes through a confirm sheet.
 */
export function OpenWorkoutTile({ workout: listed }: { workout: WorkoutDto }) {
  const router = useRouter();
  const { workout: detail, startedAtMs, finish, abandon, isChangingStatus, statusError } = useWorkout(listed.id);
  // Until the detail (with the clock correction) arrives, use the listed start time.
  const startMs = startedAtMs ?? (listed.startedAt ? Date.parse(listed.startedAt) : null);
  const { secondsLeft, isOver } = useCountdown(startMs, listed.timeCapSeconds);
  const [confirming, setConfirming] = useState(false);

  const totalReps = detail?.totalReps ?? listed.totalReps;
  const level = LEVEL_LABEL[listed.scaling];
  const capClock = formatClock(listed.timeCapSeconds);
  const inSetup = listed.status === "setup";

  const finishAndReview = async () => {
    try {
      await finish();
      router.push(`/workouts/${listed.id}/review`);
    } catch {
      // statusError shows the message below.
    }
  };
  const confirmAbandon = async () => {
    setConfirming(false);
    try {
      await abandon();
    } catch {
      // statusError shows the message below.
    }
  };

  let body: ReactNode;
  if (inSetup) {
    body = (
      <>
        <Eyebrow className="text-accent-on-night">Not started yet · {level}</Eyebrow>
        <h2 className="mt-1.5 text-[22px] font-bold leading-tight tracking-[-0.02em] text-surface">
          Camera setup not finished
        </h2>
        <p className="mt-1.5 text-[15px] leading-snug text-night-muted">
          The clock hasn&apos;t started. Finish setting up your camera to begin.
        </p>
        <Link href={`/workouts/${listed.id}/setup`} className={primaryClass}>
          Continue setup
          <ChevronRight size={20} strokeWidth={2.5} aria-hidden />
        </Link>
      </>
    );
  } else if (isOver) {
    body = (
      <>
        <Eyebrow className="text-accent-on-night">Time&apos;s up · {level}</Eyebrow>
        <h2 className="mt-1.5 text-[22px] font-bold leading-tight tracking-[-0.02em] text-surface">
          Your workout ran out of time
        </h2>
        <p className="mt-1.5 text-[15px] leading-snug text-night-muted">
          The {capClock} ended while you were away. Your reps are saved.
        </p>
        <p className="mt-3.5 flex items-baseline gap-2.5">
          <span className="text-[56px] font-bold leading-none tracking-[-0.03em] tabular-nums text-surface">
            {formatScore(totalReps)}
          </span>
          <span className="text-[17px] font-light text-night-muted">scored</span>
        </p>
        <button type="button" onClick={finishAndReview} disabled={isChangingStatus} className={primaryClass}>
          {isChangingStatus ? "Finishing…" : "Finish and review"}
          <ChevronRight size={20} strokeWidth={2.5} aria-hidden />
        </button>
      </>
    );
  } else {
    const elapsed = startMs === null ? 0 : 1 - secondsLeft / listed.timeCapSeconds;
    body = (
      <>
        <Eyebrow className="text-accent-on-night">
          <span aria-hidden className="size-2.5 rounded-full bg-accent-on-night motion-safe:animate-blink" />
          Workout in progress · {level}
        </Eyebrow>
        <h2 className="sr-only">Workout in progress</h2>
        <p className="mt-2.5 flex items-baseline gap-2.5">
          <span role="timer" className="text-[56px] font-bold leading-none tracking-[-0.03em] tabular-nums text-surface">
            {formatClock(secondsLeft)}
          </span>
          <span className="text-[17px] font-light text-night-muted">left of {capClock}</span>
        </p>
        <div aria-hidden className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
          <div className="h-full rounded-full bg-accent-on-night" style={{ width: `${elapsed * 100}%` }} />
        </div>
        <p className="mt-3 flex flex-wrap gap-x-4 text-[15px] text-night-muted">
          <span>
            So far <b className="font-bold tabular-nums text-surface">{formatScore(totalReps)}</b>
          </span>
          {listed.startedAt ? (
            <span>
              Started <b className="font-bold text-surface">{formatTime(listed.startedAt)}</b>
            </span>
          ) : null}
        </p>
        <Link href={`/workouts/${listed.id}/live`} className={primaryClass}>
          <Play size={18} fill="currentColor" strokeWidth={0} aria-hidden />
          Resume workout
        </Link>
      </>
    );
  }

  return (
    <section className={cardClass("col-span-2 border-2 border-night bg-night")}>
      {body}
      <button type="button" onClick={() => setConfirming(true)} disabled={isChangingStatus} className={quietClass}>
        {inSetup ? "Discard this workout" : "Abandon workout"}
      </button>
      {statusError ? (
        <p role="alert" className={cn("mt-3 text-[15px] font-medium text-danger-on-night")}>
          That didn&apos;t work. Check your connection and try again.
        </p>
      ) : null}
      <ConfirmSheet
        open={confirming}
        onOpenChange={setConfirming}
        title={inSetup ? "Discard this workout?" : "Abandon this workout?"}
        description={
          inSetup
            ? "It hasn't started, so nothing is lost. You can start a new one any time."
            : `Your ${scoreWords(totalReps)} won't count toward your best scores. This can't be undone.`
        }
        confirmLabel={inSetup ? "Discard" : "Abandon"}
        onConfirm={confirmAbandon}
      />
    </section>
  );
}

/** "3 rounds and 7 reps", for sentences. */
function scoreWords(totalReps: number): string {
  const { rounds, extraReps } = toScore(totalReps);
  return `${rounds} ${rounds === 1 ? "round" : "rounds"} and ${extraReps} ${extraReps === 1 ? "rep" : "reps"}`;
}
