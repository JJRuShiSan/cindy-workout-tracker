"use client";

import { RotateCcw, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CameraView } from "@/components/camera-view";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { Countdown, countdownPhase, TimeProgress, type CountdownPhase } from "@/components/countdown";
import { RepCounter } from "@/components/rep-counter";
import { ScoreBadge } from "@/components/score-badge";
import { SkeletonOverlay } from "@/components/skeleton-overlay";
import { StepStrip } from "@/components/step-strip";
import { useCamera } from "@/hooks/use-camera";
import { useCountdown } from "@/hooks/use-countdown";
import { useLiveDetection } from "@/hooks/use-live-detection";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { playCue, unlockAudio } from "@/lib/audio";
import { formatScore, nextMovement, ROUND, TIME_CAP_SECONDS, type Movement } from "@/lib/cindy";
import { DETECTABLE_MOVEMENTS } from "@/lib/pose/movements";
import type { NoRepReason, RepCounterEvent, RepHint } from "@/lib/pose/rep-counter";
import { cn } from "@/lib/utils";
import { useLiveWorkoutStore } from "@/stores/live-workout.store";

const FLASH_MS = 300;
const NO_REP_MS = 1500;

/** Cindy, or a test mode that counts one movement with no clock. */
type Mode = "cindy" | Movement;

/** Tabs, in Cindy's round order. */
const MODES: readonly (readonly [Mode, string])[] = [
  ["cindy", "Cindy"],
  ["pull_up", "Pull-ups"],
  ["push_up", "Push-ups"],
  ["squat", "Squats"],
];

const TEST_LABEL: Record<Movement, string> = {
  pull_up: "Pull-ups",
  push_up: "Push-ups",
  squat: "Squats",
};

const TEST_RULE: Record<Movement, string> = {
  pull_up: "rep: arms ≥ 150°, then Chin above 0",
  push_up: "rep: elbow ≤ 90° then ≥ 155°",
  squat: "rep: Depth above 0, then Hip ≥ 165°",
};

const HINT_TEXT: Record<RepHint, string> = {
  manual: "",
  cant_see_you: "Can't see you · step back into frame",
  get_in_position: "Get into a plank, side-on to the camera",
  straighten_arms: "Straighten your arms to start",
  go_down: "Go down · chest to the floor",
  push_up: "Push back up",
  get_on_bar: "Hang from the bar · hands and head in view",
  hang_straight: "Hang with straight arms to start",
  pull_up: "Pull · chin over the bar",
  lower_down: "Lower to straight arms",
  stand_side_on: "Stand up, side-on to the camera",
  stand_tall_to_start: "Stand tall to start",
  squat_down: "Squat · hips below knees",
  stand_up: "Stand all the way up",
};

const NO_REP_TEXT: Record<NoRepReason, string> = {
  go_lower: "No rep · go lower",
  keep_body_straight: "No rep · keep your body straight",
  chin_over_bar: "No rep · chin over the bar",
  full_hang: "No rep · straighten your arms at the bottom",
  stand_tall: "No rep · stand all the way up",
};

/**
 * Live workout screen (single page for now).
 *
 * Modes:
 * - Cindy: the 20-minute workout. The camera counts every movement; ±1 fixes
 *   the count by hand.
 * - Pull-ups / Push-ups / Squats test: no clock, just the camera counting one
 *   movement, with the live measured values shown for tuning the thresholds.
 *
 * NOTE: counts and the start time live in local state until the API exists.
 */
export function LiveWorkoutScreen() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const camera = useCamera(videoRef);
  const soundOn = useLiveWorkoutStore((s) => s.soundOn);

  const [mode, setMode] = useState<Mode>("cindy");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [totalReps, setTotalReps] = useState(0);
  const [practiceReps, setPracticeReps] = useState(0);
  const [flash, setFlash] = useState<"plus" | "minus" | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [noRep, setNoRep] = useState<NoRepReason | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const { secondsLeft, isOver } = useCountdown(startedAt, TIME_CAP_SECONDS);
  const started = startedAt !== null;
  const phase = countdownPhase(secondsLeft, started);
  const next = nextMovement(totalReps);
  const stepIndex = ROUND.findIndex((s) => s.movement === next.movement);

  // Which movement the camera should look for, and whether it should look at all.
  const testing = mode !== "cindy";
  const detectMovement: Movement = testing ? mode : next.movement;
  const detectable = DETECTABLE_MOVEMENTS.includes(detectMovement);
  const detecting = camera.state === "ready" && detectable && (testing || (started && !isOver));

  const readoutRef = useRef<HTMLSpanElement>(null);
  const detection = useLiveDetection({
    videoRef,
    enabled: detecting,
    movement: detectMovement,
    onEvent: handleEvent,
    onReadout: testing
      ? (text) => {
          if (readoutRef.current) readoutRef.current.textContent = text;
        }
      : undefined,
  });

  useWakeLock(camera.state === "ready" || (started && !isOver));

  // Clear the +1 flash and the no-rep message after a moment.
  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), FLASH_MS);
    return () => window.clearTimeout(id);
  }, [flash, flashKey]);
  useEffect(() => {
    if (!noRep) return;
    const id = window.setTimeout(() => setNoRep(null), NO_REP_MS);
    return () => window.clearTimeout(id);
  }, [noRep, flashKey]);

  // Time warnings (Cindy mode only).
  const lastPhase = useRef<CountdownPhase>(phase);
  useEffect(() => {
    if (lastPhase.current === phase) return;
    lastPhase.current = phase;
    if (phase === "minute") playCue("one_minute", { sound: soundOn, speech: "One minute" });
    if (phase === "final") playCue("ten_seconds", { sound: soundOn, speech: "Ten seconds" });
    if (phase === "over") playCue("time", { sound: soundOn, speech: "Time" });
  }, [phase, soundOn]);

  function bump(delta: 1 | -1) {
    if (testing) setPracticeReps((n) => Math.max(0, n + delta));
    else setTotalReps((n) => Math.max(0, n + delta));
    setFlash(delta > 0 ? "plus" : "minus");
    setFlashKey((k) => k + 1);
  }

  function handleEvent(event: RepCounterEvent) {
    if (event.type === "RepDetected") {
      setNoRep(null);
      bump(1);
      playCue("rep", { sound: soundOn });
    } else {
      setNoRep(event.reason);
      setFlashKey((k) => k + 1);
      playCue("no_rep", { sound: soundOn, speech: NO_REP_TEXT[event.reason].replace("No rep · ", "") });
    }
  }

  function reset() {
    if (testing) {
      setPracticeReps(0);
    } else {
      setStartedAt(null);
      setTotalReps(0);
    }
    setFlash(null);
    setNoRep(null);
    setConfirmReset(false);
    detection.reset();
  }

  const onResetPress = () => {
    if (mode === "cindy" && started && !isOver) setConfirmReset(true);
    else reset();
  };

  const turnOnCamera = () => {
    unlockAudio();
    void camera.start();
  };

  // Bottom line on the camera card.
  const cameraMessage = (() => {
    if (mode === "cindy" && !started) return null;
    if (noRep) return { text: NO_REP_TEXT[noRep], tone: "bad" as const };
    if (!detectable) return { text: `Count ${next.label.toLowerCase()} with +1`, tone: "neutral" as const };
    if (detection.pose.status === "loading") return { text: "Loading pose detection…", tone: "neutral" as const };
    if (detection.pose.status === "error")
      return { text: detection.pose.error ?? "Pose detection failed", tone: "bad" as const };
    if (flash === "plus") return { text: "Good rep", tone: "good" as const };
    if (detection.hint && detection.hint !== "manual") return { text: HINT_TEXT[detection.hint], tone: "neutral" as const };
    return null;
  })();

  const resetDisabled = testing ? practiceReps === 0 : !started && totalReps === 0;

  return (
    <main className="flex h-full flex-col gap-3 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-[max(env(safe-area-inset-top),12px)] short:gap-2">
      {/* Header: mode switch + reset */}
      <header className="flex h-11 shrink-0 items-center justify-between">
        <div role="tablist" aria-label="Mode" className="flex h-10 rounded-full bg-sunken p-1">
          {MODES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              disabled={mode !== value && mode === "cindy" && started && !isOver}
              onClick={() => {
                if (value === mode) return;
                setMode(value);
                setPracticeReps(0);
                setNoRep(null);
              }}
              className={cn(
                "rounded-full px-2.5 text-sm font-medium transition-colors disabled:opacity-40 short:px-2",
                mode === value ? "bg-surface font-bold text-ink-strong shadow-sm" : "text-muted",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onResetPress}
          disabled={resetDisabled}
          aria-label="Reset"
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted active:bg-sunken disabled:opacity-30"
        >
          <RotateCcw size={20} aria-hidden />
        </button>
      </header>

      {/* Top block */}
      {mode === "cindy" ? (
        <section className="shrink-0 space-y-2">
          <div className="flex items-end justify-between">
            <Countdown secondsLeft={secondsLeft} phase={phase} />
            <ScoreBadge totalReps={totalReps} />
          </div>
          <TimeProgress fraction={started ? 1 - secondsLeft / TIME_CAP_SECONDS : 0} phase={phase} />
        </section>
      ) : (
        <section className="flex shrink-0 items-end justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">
              {TEST_LABEL[mode]}
            </p>
            <p
              key={flashKey}
              className={cn(
                "text-[72px] font-bold leading-none tracking-[-0.04em] tabular-nums text-ink-strong short:text-[56px]",
                flash === "plus" && "animate-pop motion-reduce:animate-none",
              )}
            >
              {practiceReps}
            </p>
          </div>
          <p className="pb-1 text-right text-[15px] font-normal leading-snug text-muted tabular-nums">
            <span ref={readoutRef} key={mode}>
              –
            </span>
            <br />
            <span className="text-xs">{TEST_RULE[mode]}</span>
          </p>
        </section>
      )}

      <CameraView
        videoRef={videoRef}
        state={camera.state}
        facingMode={camera.facingMode}
        canSwitch={camera.canSwitch}
        started={testing || started}
        repFlash={flash === "plus"}
        onStart={turnOnCamera}
        onSwitch={() => void camera.switchCamera()}
        overlay={<SkeletonOverlay ref={detection.overlayRef} mirrored={camera.facingMode === "user"} />}
        message={cameraMessage}
        finishedOverlay={
          mode === "cindy" && isOver ? (
            <>
              <p className="text-[56px] font-bold leading-none tracking-[-0.03em]">Time!</p>
              <p className="mt-2 text-[15px] font-medium text-surface/80">Final score</p>
              <p className="text-[40px] font-bold tabular-nums">{formatScore(totalReps)}</p>
            </>
          ) : undefined
        }
      />

      {mode === "cindy" ? (
        <>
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
                onStart={() => {
                  unlockAudio();
                  setStartedAt(Date.now());
                }}
              />
            )}
          </div>
        </>
      ) : (
        <div
          className={cn(
            "flex h-[84px] shrink-0 items-center justify-between gap-2 rounded-[20px] px-2 transition-colors duration-300",
            flash === "plus" ? "bg-success-tint" : flash === "minus" ? "bg-sunken" : "bg-transparent",
          )}
        >
          <CountButton label="Remove one rep" onClick={() => bump(-1)} disabled={practiceReps === 0}>
            −1
          </CountButton>
          <p className="text-center text-[15px] font-medium text-muted">
            {camera.state === "ready" ? "Counted by camera" : "Turn on the camera"}
            <br />
            <span className="font-normal">or fix with ±1</span>
          </p>
          <CountButton label="Add one rep" onClick={() => bump(1)}>
            +1
          </CountButton>
        </div>
      )}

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

function CountButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-16 w-[72px] shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-[28px] font-medium text-ink transition active:scale-95 active:bg-sunken disabled:opacity-40 motion-reduce:active:scale-100"
    >
      {children}
    </button>
  );
}
