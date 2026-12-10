"use client";

import { Camera, Check, LockKeyhole, Play, Smartphone } from "@/components/icons";
import { useRef, useState } from "react";
import { CameraView } from "@/components/camera-view";
import { Countdown, TimeProgress } from "@/components/countdown";
import { OpenWorkoutTile } from "@/components/dashboard/open-workout-tile";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { BOTTOM_NAV_PADDING, BottomNav } from "@/components/nav/bottom-nav";
import { ScoreBadge } from "@/components/score-badge";
import { SkeletonOverlay } from "@/components/skeleton-overlay";
import { StepStrip } from "@/components/step-strip";
import { useCamera, type CameraState } from "@/hooks/use-camera";
import { useFramingCheck } from "@/hooks/use-framing-check";
import { useLaunchWorkout } from "@/hooks/use-launch-workout";
import { useWorkouts } from "@/hooks/use-workouts";
import { unlockAudio } from "@/lib/audio";
import { ROUND, TIME_CAP_SECONDS } from "@/lib/cindy";
import { findOpenWorkout, RECENT_WORKOUT_LIMIT } from "@/lib/dashboard";
import type { FramingStatus } from "@/lib/pose/framing";
import { cn } from "@/lib/utils";
import { useLiveWorkoutStore } from "@/stores/live-workout.store";
import type { WorkoutScaling } from "@/types/api";
import { LevelChoice, NoteRow } from "./level-choice";
import { PracticePanel } from "./practice-panel";
import { PRACTICE_ENABLED, WorkoutTabs, type StartMode } from "./workout-tabs";

const BLOCKED: readonly CameraState[] = ["denied", "insecure", "unavailable", "in_use", "error"];

const FRAMING_TEXT: Record<Exclude<FramingStatus, { ok: true }>["reason"], string> = {
  no_person: "Step into view",
  too_close: "Move the phone further away",
  partial_body: "Move back · whole body in view",
  bar_not_visible: "Hang from the bar for a second",
};

const buttonBase =
  "flex h-16 w-full shrink-0 items-center justify-center gap-2.5 rounded-full text-h2  tracking-[-0.01em] transition active:scale-[.98] disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary short:h-14";
const primaryButton = cn(buttonBase, "bg-accent text-primary active:bg-accent");
const outlineButton = cn(buttonBase, "border-2 border-accent bg-surface text-text active:bg-surface");

/**
 * Start + camera setup on one screen, with no page scroll. Cindy: pick the
 * level, set up the camera (the only screen that asks for it), and Start
 * workout runs a 10 s get-ready countdown before the clock starts on the live
 * screen. The other tabs are practice for one movement: no clock, not saved.
 */
export function StartScreen() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const camera = useCamera(videoRef);
  const soundOn = useLiveWorkoutStore((s) => s.soundOn);

  const [mode, setMode] = useState<StartMode>("cindy");
  const launch = useLaunchWorkout({ sound: soundOn });

  const recent = useWorkouts({ limit: RECENT_WORKOUT_LIMIT });
  const open = findOpenWorkout(recent.data ?? []);
  // The workout being launched shows up here once started: it isn't "another" workout.
  const running = open?.status === "in_progress" && !launch.busy ? open : null;
  const staleSetup = open?.status === "setup" ? open : null;
  // Until we know whether a workout is already open, Start waits (a failed list doesn't block it).
  const knowsOpen = !recent.isPending;

  // "Continue setup" keeps the level and note picked before; changing them is the user's choice.
  const [levelChoice, setLevel] = useState<WorkoutScaling | null>(null);
  const [noteChoice, setNote] = useState<string | null>(null);
  const level = levelChoice ?? staleSetup?.scaling ?? "rx";
  const note = noteChoice ?? staleSetup?.notes ?? "";
  const cindy = mode === "cindy";
  const live = camera.state === "ready";
  const { framing, overlayRef: skeletonRef, pose } = useFramingCheck(videoRef, cindy && live && !running);
  const framedOk = framing.status?.ok === true;

  const turnOnCamera = () => {
    unlockAudio();
    void camera.start();
  };
  const startWorkout = () => {
    unlockAudio();
    launch.begin({ scaling: level, notes: level === "scaled" && note ? note : null, staleSetupId: staleSetup?.id });
  };

  const counting = launch.state.phase === "counting" ? launch.state.secondsLeft : null;
  const firstStep = ROUND[0]!;

  // Bottom line on the camera card while it's on (Cindy tab).
  const cameraMessage = (() => {
    if (!cindy || !live || launch.busy) return null;
    if (pose.status === "loading") return { text: "Getting ready…", tone: "neutral" as const };
    if (pose.status === "error")
      return { text: "Body tracking didn't load. You can still start.", tone: "bad" as const };
    if (!framing.status) return { text: "Step into view", tone: "neutral" as const };
    if (framing.status.ok) return { text: "✓ Looking good", tone: "good" as const };
    return { text: FRAMING_TEXT[framing.status.reason], tone: "neutral" as const };
  })();

  return (
    <div className={cn("relative flex h-full flex-col", BOTTOM_NAV_PADDING)}>
      <header className="shrink-0 pt-[env(safe-area-inset-top)]">
        <div className="flex h-16 items-center gap-2 px-3">
        <Link
          href="/dashboard"
          aria-label="CindyScore, go to Home"
          className="flex min-h-11 items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <LogoMark size="sm" />
        </Link>
        <div className="flex min-w-0 flex-1 justify-center">
          {PRACTICE_ENABLED ? <WorkoutTabs mode={mode} onChange={setMode} locked={launch.busy} /> : null}
        </div>
        {/* Balances the logo so the tabs stay centred. */}
        <span aria-hidden className="w-10 shrink-0" />
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-3 pt-3 short:gap-2 short:pt-2">
        {cindy ? (
          <>
            <section className="shrink-0 space-y-2" aria-label="Clock">
              <div className="flex items-end justify-between">
                <Countdown secondsLeft={TIME_CAP_SECONDS} phase="running" />
                <ScoreBadge totalReps={0} />
              </div>
              <TimeProgress fraction={0} phase="running" />
              <p className="text-caption text-secondary tiny:hidden">As many rounds as you can in {TIME_CAP_SECONDS / 60} minutes</p>
            </section>

            {running ? (
              <div className="flex min-h-0 flex-1 flex-col justify-center">
                <OpenWorkoutTile workout={running} />
              </div>
            ) : (
              <CameraView
                videoRef={videoRef}
                state={camera.state}
                facingMode={camera.facingMode}
                canSwitch={camera.canSwitch}
                started={false}
                repFlash={false}
                framed={framedOk && !launch.busy}
                showGuide={false}
                onStart={turnOnCamera}
                onSwitch={() => void camera.switchCamera()}
                idleContent={<CameraTips />}
                overlay={
                  <>
                    <SkeletonOverlay ref={skeletonRef} mirrored={camera.facingMode === "user"} />
                    {!launch.busy ? <FramingPills wholeBody={framing.wholeBody} barSeen={framing.barSeen} /> : null}
                  </>
                }
                message={cameraMessage}
                finishedOverlay={
                  counting !== null ? (
                    <div aria-live="assertive" className="text-center">
                      <p className="text-[96px] leading-none tabular-nums short:text-[72px]">{counting}</p>
                      <p className="mt-2 text-h2">Get to the bar</p>
                      <p className="mt-1 text-[15px] text-secondary">
                        {firstStep.label} first · {firstStep.reps} reps
                      </p>
                    </div>
                  ) : launch.state.phase === "starting" ? (
                    <p className="text-h1">Go!</p>
                  ) : undefined
                }
              />
            )}

            <div className="shrink-0">
              <StepStrip activeIndex={0} started={false} />
            </div>

            {running ? null : (
              <>
                <LevelChoice value={level} onChange={setLevel} disabled={launch.busy} />
                {level === "scaled" ? <NoteRow note={note} onChange={setNote} disabled={launch.busy} /> : null}
                {launch.state.phase === "failed" ? (
                  <p role="alert" className="shrink-0 text-center text-[15px] text-accent">
                    {launch.state.message}
                  </p>
                ) : null}
                <MainButton
                  ready={knowsOpen}
                  camera={camera.state}
                  framedOk={framedOk}
                  launch={launch.state.phase}
                  onCamera={turnOnCamera}
                  onStart={startWorkout}
                  onCancel={launch.cancel}
                />
              </>
            )}
          </>
        ) : (
          <PracticePanel
            key={mode}
            movement={mode}
            videoRef={videoRef}
            camera={camera}
            soundOn={soundOn}
            onTurnOnCamera={turnOnCamera}
          />
        )}
      </main>

      {/* Locked during the get-ready countdown: leaving would cancel the new workout. */}
      <BottomNav locked={launch.busy} />

      {/* Phones turned sideways: ask to rotate back (portrait only for now). */}
      <div className="absolute inset-0 z-60 hidden flex-col items-center justify-center gap-3 bg-primary text-center sideways:flex">
        <Smartphone size={36} strokeWidth={1.5} className="text-accent" aria-hidden />
        <p className="text-h2 text-text">Turn your phone upright</p>
        <p className="text-[15px] text-secondary">CindyScore works in portrait for now.</p>
      </div>
    </div>
  );
}

function MainButton({
  ready,
  camera,
  framedOk,
  launch,
  onCamera,
  onStart,
  onCancel,
}: {
  ready: boolean;
  camera: CameraState;
  framedOk: boolean;
  launch: "idle" | "counting" | "starting" | "failed";
  onCamera: () => void;
  onStart: () => void;
  onCancel: () => void;
}) {
  if (launch === "counting")
    return (
      <button type="button" onClick={onCancel} className={outlineButton}>
        Cancel
      </button>
    );
  if (launch === "starting")
    return (
      <button type="button" disabled className={outlineButton}>
        Starting…
      </button>
    );
  if (launch === "failed")
    return (
      <button type="button" onClick={onStart} className={primaryButton}>
        Try again
      </button>
    );
  if (camera === "idle")
    return (
      <button type="button" onClick={onCamera} className={primaryButton}>
        <Camera size={22} aria-hidden /> Turn on camera
      </button>
    );
  if (camera === "requesting")
    return (
      <button type="button" disabled className={outlineButton}>
        Waiting for permission…
      </button>
    );
  if (BLOCKED.includes(camera))
    return (
      <div className="shrink-0">
        <button type="button" onClick={onStart} disabled={!ready} className={outlineButton}>
          <Play size={20} fill="currentColor" strokeWidth={0} aria-hidden /> Start without camera
        </button>
        <p className="mt-1 text-center text-[13px] text-secondary">You&apos;ll count every rep with +1</p>
      </div>
    );
  return (
    <button type="button" onClick={onStart} disabled={!ready} className={framedOk ? primaryButton : outlineButton}>
      <Play size={20} fill="currentColor" strokeWidth={0} aria-hidden /> {framedOk ? "Start workout" : "Start anyway"}
    </button>
  );
}

/** Shown in the camera card before the camera is on. */
function CameraTips() {
  const tips = ["Phone 2–3 m away, side-on to you", "Bar and floor space in view", "Prop it upright, so it stays still"];
  return (
    <div className="flex flex-col items-center gap-3 short:gap-2">
      <p className="text-h2">Set up your camera</p>
      <ol className="space-y-2 text-left text-[15px] text-secondary short:space-y-1">
        {tips.map((tip, i) => (
          <li key={tip} className="flex items-center gap-2.5">
            <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-surface text-[13px]">
              {i + 1}
            </span>
            {tip}
          </li>
        ))}
      </ol>
      <p className="flex items-center gap-1.5 text-[13px] text-secondary">
        <LockKeyhole size={14} aria-hidden /> Video never leaves this phone
      </p>
    </div>
  );
}

/** "Whole body" and "Bar in view", turning green as each check passes. */
function FramingPills({ wholeBody, barSeen }: { wholeBody: boolean; barSeen: boolean }) {
  const pill = (ok: boolean, label: string) => (
    <span
      className={cn(
        "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px]  transition-colors",
        ok ? "bg-accent-tint text-accent" : "bg-scrim text-text",
      )}
    >
      {ok ? <Check size={15} strokeWidth={2.75} aria-hidden /> : <span aria-hidden className="size-3 rounded-md border-2 border-secondary" />}
      {label}
      <span className="sr-only">{ok ? "done" : "not yet"}</span>
    </span>
  );
  return (
    <div className="absolute inset-x-3 bottom-[60px] flex gap-2">
      {pill(wholeBody, "Whole body")}
      {pill(barSeen, "Bar in view")}
    </div>
  );
}
