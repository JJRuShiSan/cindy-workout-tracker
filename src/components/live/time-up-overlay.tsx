"use client";

import { useEffect, useRef } from "react";
import { formatScore, toScore } from "@/lib/cindy";

/** Seconds "Time!" stays up after the workout is saved, before the summary opens on its own. */
export const TIME_UP_AUTO_SECONDS = 5;

/**
 * Full-screen "Time!" with the final score. While the reps are still being
 * saved it says so; once saved, a bar fills for 5 s and then `onContinue`
 * runs. "See your score now" doesn't wait. If saving the end failed, nothing
 * moves on by itself: Try again.
 */
export function TimeUpOverlay({
  totalReps,
  saved,
  failed,
  onRetry,
  title = "Time!",
  onContinue,
}: {
  totalReps: number;
  saved: boolean;
  failed: boolean;
  onRetry: () => void;
  title?: string;
  onContinue: () => void;
}) {
  const { rounds, extraReps } = toScore(totalReps);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const onContinueRef = useRef(onContinue);
  useEffect(() => {
    onContinueRef.current = onContinue;
  });

  useEffect(() => {
    buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!saved) return;
    const id = window.setTimeout(() => onContinueRef.current(), TIME_UP_AUTO_SECONDS * 1000);
    return () => window.clearTimeout(id);
  }, [saved]);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="time-up-title"
      className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-2 bg-night px-6 pb-[max(env(safe-area-inset-bottom),24px)] text-center text-surface"
    >
      <p id="time-up-title" className="text-[128px] font-bold leading-none tracking-[-0.05em] short:text-[104px]">
        {title}
      </p>
      <p className="mt-4 text-[13px] font-bold uppercase tracking-[0.1em] text-night-muted">Final score</p>
      <p className="text-[84px] font-bold leading-none tracking-[-0.03em] tabular-nums short:text-[72px]">{formatScore(totalReps)}</p>
      <p className="text-[17px] text-night-muted">
        {rounds} {rounds === 1 ? "round" : "rounds"} + {extraReps} {extraReps === 1 ? "rep" : "reps"}
      </p>

      <div className="mt-8 w-full max-w-[340px] space-y-3">
        <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-white/15">
          {saved ? (
            <div
              className="h-full origin-left rounded-full bg-accent motion-reduce:hidden"
              style={{ animation: `time-up-fill ${TIME_UP_AUTO_SECONDS}s linear forwards` }}
            />
          ) : null}
        </div>
        <p role="status" className="text-[15px] text-night-muted">
          {failed
            ? "Couldn't save the end of your workout."
            : saved
              ? `Your summary opens in ${TIME_UP_AUTO_SECONDS} seconds`
              : "Saving your reps…"}
        </p>
        {failed ? (
          <button
            type="button"
            onClick={onRetry}
            className="flex h-14 w-full items-center justify-center rounded-full text-base font-bold text-surface ring-[1.5px] ring-inset ring-white/40 active:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night"
          >
            Try again
          </button>
        ) : null}
        <button
          ref={buttonRef}
          type="button"
          onClick={onContinue}
          className="flex h-16 w-full items-center justify-center rounded-full bg-accent text-lg font-bold text-ink-strong active:bg-accent-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night focus-visible:ring-offset-2 focus-visible:ring-offset-night"
        >
          See your score now
        </button>
      </div>
    </div>
  );
}
