"use client";

import { Check, Smartphone } from "@/components/icons";
import { useRef, useState } from "react";
import { CameraView } from "@/components/camera-view";
import { OpenWorkoutTile } from "@/components/dashboard/open-workout-tile";
import { BOTTOM_NAV_PADDING, BottomNav } from "@/components/nav/bottom-nav";
import { SkeletonOverlay } from "@/components/skeleton-overlay";
import { useCamera, type CameraState } from "@/hooks/use-camera";
import { useFramingCheck } from "@/hooks/use-framing-check";
import { useLaunchWorkout } from "@/hooks/use-launch-workout";
import { useWorkouts } from "@/hooks/use-workouts";
import { unlockAudio } from "@/lib/audio";
import { ROUND } from "@/lib/cindy";
import { findOpenWorkout, RECENT_WORKOUT_LIMIT } from "@/lib/dashboard";
import type { FramingStatus } from "@/lib/pose/framing";
import { cn } from "@/lib/utils";
import { useLiveWorkoutStore } from "@/stores/live-workout.store";
import { pillButtonClass } from "@/components/pill-button";
import { START } from "./content";
import { PracticePanel } from "./practice-panel";
import { PRACTICE_ENABLED, WorkoutTabs, type StartMode } from "./workout-tabs";

const BLOCKED: readonly CameraState[] = ["denied", "insecure", "unavailable", "in_use", "error"];

const FRAMING_TEXT: Record<Exclude<FramingStatus, { ok: true }>["reason"], string> = {
  no_person: "Step into view",
  too_close: "Move the phone further away",
  partial_body: "Move back · whole body in view",
  bar_not_visible: "Hang from the bar for a second",
};

const primaryButton = pillButtonClass("primary");
const outlineButton = pillButtonClass("secondary");

/** Room kept at the bottom of the camera for the "Cindy Workout" label and pills (Figma: 575 to 670 of 680). */
const INFO_HEIGHT = 84;

/**
 * Start + camera setup on one screen (docs/design/start.png), no page scroll:
 * the camera fills the screen above the START CINDY bar, with the round
 * written over its bottom edge. This is the only screen that asks for the
 * camera. START CINDY runs a 10 s get-ready countdown before the clock starts
 * on the live screen. Practice tabs (one movement, no clock, not saved) are
 * hidden for now (PRACTICE_ENABLED).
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

  // The design has no level choice: Standard, or the level of a setup being continued.
  // (Whether Modified stays is the owner's open question.)
  const level = staleSetup?.scaling ?? "rx";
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
    launch.begin({ scaling: level, notes: staleSetup?.notes ?? null, staleSetupId: staleSetup?.id });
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
      {PRACTICE_ENABLED ? (
        <header className="shrink-0 pt-[env(safe-area-inset-top)]">
          <div className="flex h-16 items-center justify-center px-3">
            <WorkoutTabs mode={mode} onChange={setMode} locked={launch.busy} />
          </div>
        </header>
      ) : null}

      <main className="flex min-h-0 flex-1 flex-col">
        {cindy ? (
          <>
            <h1 className="sr-only">Start Cindy</h1>
            <div className={cn("relative flex min-h-0 flex-1 flex-col", !PRACTICE_ENABLED && "pt-[env(safe-area-inset-top)]")}>
              {running ? (
                <div className="flex flex-1 flex-col justify-center px-6">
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
                  bottomInset={launch.busy ? 0 : INFO_HEIGHT}
                  messageVariant="tint"
                  className="min-h-0 rounded-none"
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
                        <p className="mt-1 text-body text-secondary">
                          {firstStep.label} first · {firstStep.reps} reps
                        </p>
                      </div>
                    ) : launch.state.phase === "starting" ? (
                      <p className="text-h1">Go!</p>
                    ) : undefined
                  }
                />
              )}

              {running || launch.busy ? null : <RoundInfo />}
            </div>

            {running ? null : (
              <div className="flex h-[100px] shrink-0 flex-col justify-center gap-1 bg-primary px-6">
                {launch.state.phase === "failed" ? (
                  <p role="alert" className="text-center text-caption text-accent">
                    {launch.state.message}
                  </p>
                ) : null}
                <MainButton
                  ready={knowsOpen}
                  camera={camera.state}
                  launch={launch.state.phase}
                  onCamera={turnOnCamera}
                  onStart={startWorkout}
                  onCancel={launch.cancel}
                />
              </div>
            )}
          </>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-3">
            <PracticePanel
              key={mode}
              movement={mode}
              videoRef={videoRef}
              camera={camera}
              soundOn={soundOn}
              onTurnOnCamera={turnOnCamera}
            />
          </div>
        )}
      </main>

      {/* Locked during the get-ready countdown: leaving would cancel the new workout. */}
      <BottomNav locked={launch.busy} />

      {/* Phones turned sideways: ask to rotate back (portrait only for now). */}
      <div className="absolute inset-0 z-60 hidden flex-col items-center justify-center gap-3 bg-primary text-center sideways:flex">
        <Smartphone size={36} className="text-accent" />
        <p className="text-h2 text-text">Turn your phone upright</p>
        <p className="text-body text-secondary">CindyScore works in portrait for now.</p>
      </div>
    </div>
  );
}

/** "Cindy Workout" and one pill per move, over the bottom of the camera (Figma: label centred at 614, pills 634 to 670). */
function RoundInfo() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[10px] px-6">
      <p className="text-h1 leading-6 text-text">{START.title}</p>
      <ul aria-label="One round" className="mt-2 flex gap-[9px]">
        {START.moves.map((move) => (
          <li key={move.key} className="flex h-9 items-center rounded-md bg-accent-tint px-[5px] text-h2 text-accent">
            {move.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MainButton({
  ready,
  camera,
  launch,
  onCamera,
  onStart,
  onCancel,
}: {
  ready: boolean;
  camera: CameraState;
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
        Turn on camera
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
      <>
        <button type="button" onClick={onStart} disabled={!ready} aria-describedby="no-camera-hint" className={outlineButton}>
          Start without camera
        </button>
        <span id="no-camera-hint" className="sr-only">
          You&apos;ll count every rep with +1
        </span>
      </>
    );
  return (
    <button type="button" onClick={onStart} disabled={!ready} className={primaryButton}>
      Start Cindy
    </button>
  );
}

/** Shown in the camera area before the camera is on. */
function CameraTips() {
  return <p className="text-h2">Set up your camera</p>;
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
    // Above the status line, which sits above the round info.
    <div style={{ bottom: 60 + INFO_HEIGHT }} className="absolute inset-x-3 flex gap-2">
      {pill(wholeBody, "Whole body")}
      {pill(barSeen, "Bar in view")}
    </div>
  );
}
