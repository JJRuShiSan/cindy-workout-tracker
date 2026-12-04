"use client";

import { RotateCcw, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CameraView } from "@/components/camera-view";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { Countdown, countdownPhase, TimeProgress } from "@/components/countdown";
import { RepCounter } from "@/components/rep-counter";
import { ScoreBadge } from "@/components/score-badge";
import { StepStrip } from "@/components/step-strip";
import { useCamera } from "@/hooks/use-camera";
import { useCountdown } from "@/hooks/use-countdown";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { formatScore, nextMovement, ROUND, TIME_CAP_SECONDS } from "@/lib/cindy";

const FLASH_MS = 300;

/**
 * Live workout screen (single page for now).
 *
 * NOTE: reps and the start time live in local state until the API exists.
 * Later they come from TanStack Query (use-workout / use-log-rep) and the
 * server's started_at, and nothing here is lost on refresh.
 */
export function LiveWorkoutScreen() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const camera = useCamera(videoRef);

  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [totalReps, setTotalReps] = useState(0);
  const [flash, setFlash] = useState<"plus" | "minus" | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  const { secondsLeft, isOver } = useCountdown(startedAt, TIME_CAP_SECONDS);
  const started = startedAt !== null;
  const phase = countdownPhase(secondsLeft, started);
  const next = nextMovement(totalReps);
  const stepIndex = ROUND.findIndex((s) => s.movement === next.movement);

  useWakeLock(camera.state === "ready" || (started && !isOver));

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), FLASH_MS);
    return () => window.clearTimeout(id);
  }, [flash, flashKey]);

  const bump = (delta: 1 | -1) => {
    setTotalReps((n) => Math.max(0, n + delta));
    setFlash(delta > 0 ? "plus" : "minus");
    setFlashKey((k) => k + 1);
  };

  const reset = () => {
    setStartedAt(null);
    setTotalReps(0);
    setFlash(null);
    setConfirmReset(false);
  };

  const onResetPress = () => {
    if (started && !isOver) setConfirmReset(true);
    else reset();
  };

  return (
    <main className="flex h-full flex-col gap-3 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-[max(env(safe-area-inset-top),12px)] short:gap-2">
      {/* Header */}
      <header className="flex h-11 shrink-0 items-center justify-between">
        <p className="flex items-baseline gap-2">
          <span className="text-base font-bold text-ink-strong">Cindy</span>
          <span className="text-[15px] font-normal text-muted">{TIME_CAP_SECONDS / 60}-min AMRAP</span>
        </p>
        <button
          type="button"
          onClick={onResetPress}
          disabled={!started && totalReps === 0}
          aria-label="Reset workout"
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted active:bg-sunken disabled:opacity-30"
        >
          <RotateCcw size={20} aria-hidden />
        </button>
      </header>

      {/* Timer + score */}
      <section className="shrink-0 space-y-2">
        <div className="flex items-end justify-between">
          <Countdown secondsLeft={secondsLeft} phase={phase} />
          <ScoreBadge totalReps={totalReps} />
        </div>
        <TimeProgress fraction={started ? 1 - secondsLeft / TIME_CAP_SECONDS : 0} phase={phase} />
      </section>

      <CameraView
        videoRef={videoRef}
        state={camera.state}
        facingMode={camera.facingMode}
        canSwitch={camera.canSwitch}
        started={started}
        repFlash={flash === "plus"}
        onStart={() => void camera.start()}
        onSwitch={() => void camera.switchCamera()}
        finishedOverlay={
          isOver ? (
            <>
              <p className="text-[56px] font-bold leading-none tracking-[-0.03em]">Time!</p>
              <p className="mt-2 text-[15px] font-medium text-surface/80">Final score</p>
              <p className="text-[40px] font-bold tabular-nums">{formatScore(totalReps)}</p>
            </>
          ) : undefined
        }
      />

      <div className="shrink-0">
        <StepStrip activeIndex={stepIndex} started={started} />
      </div>

      <div className="shrink-0">
        {isOver ? (
          <button
            type="button"
            onClick={reset}
            className="h-16 w-full rounded-[20px] bg-accent text-lg font-bold text-ink-strong active:bg-accent-pressed"
          >
            New workout
          </button>
        ) : (
          <RepCounter
            next={next}
            started={started}
            disabled={isOver}
            canDecrement={totalReps > 0}
            flash={flash}
            flashKey={flashKey}
            onIncrement={() => bump(1)}
            onDecrement={() => bump(-1)}
            onStart={() => setStartedAt(Date.now())}
          />
        )}
      </div>

      <ConfirmSheet
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset workout?"
        description="The clock and your count go back to the start."
        confirmLabel="Reset"
        onConfirm={reset}
      />

      {/* Phones turned sideways: ask to rotate back (portrait only for now). */}
      <div className="absolute inset-0 z-[60] hidden flex-col items-center justify-center gap-3 bg-paper text-center sideways:flex">
        <Smartphone size={36} strokeWidth={1.5} className="text-accent" aria-hidden />
        <p className="text-lg font-bold text-ink-strong">Turn your phone upright</p>
        <p className="text-[15px] text-muted">CindyTracker works in portrait for now.</p>
      </div>
    </main>
  );
}
