"use client";

import { CameraOff, Smartphone } from "@/components/icons";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CameraView } from "@/components/camera-view";
import { countdownPhase, type CountdownPhase } from "@/components/countdown";
import { SkeletonOverlay } from "@/components/skeleton-overlay";
import { useCamera } from "@/hooks/use-camera";
import { useCountdown } from "@/hooks/use-countdown";
import { useDebugMode } from "@/hooks/use-debug-mode";
import { useLiveDetection } from "@/hooks/use-live-detection";
import { useLogRep, useVoidRep } from "@/hooks/use-log-rep";
import { useSaveStatus } from "@/hooks/use-save-status";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { useWorkout } from "@/hooks/use-workout";
import { ApiError } from "@/lib/api/client";
import { playCue, unlockAudio, type Cue } from "@/lib/audio";
import {
  nextMovement,
  repMilestone,
  ROUND,
  ROUND_REPS,
  TIME_CAP_SECONDS,
  WARNING_SECONDS,
  type Movement,
} from "@/lib/cindy";
import { detectionMovement, isTestOverride } from "@/lib/debug-override";
import { DETECTABLE_MOVEMENTS } from "@/lib/pose/movements";
import type { RepCounterEvent } from "@/lib/pose/rep-counter";
import { HINT_TEXT, NO_REP_TEXT, refusedRepText } from "@/lib/rep-messages";
import { useLiveWorkoutStore } from "@/stores/live-workout.store";
import type { RepSource } from "@/types/api";
import type { DebugPanelHandle } from "./debug-panel";
import { LivePanel } from "./live-panel";
import { StopDialog } from "./stop-dialog";
import { TimeUpOverlay } from "./time-up-overlay";

/** The debug tools (`?debug=1`): a separate chunk, so normal users never download it. */
const DebugPanel = dynamic(() => import("./debug-panel"), { ssr: false });

/**
 * Extra lift (px) for the status line over CameraView's default 12 px: 5 px
 * above the card (Figma: 639 to 675, card at 680) less the 8 px the camera
 * runs under the card = 13 px from the camera's bottom.
 */
const MESSAGE_LIFT = 1;

/** How long each message stays on the camera card. */
const NOTICE_MS = { no_rep: 1500, set: 2000, round: 1800, refused: 3000 } as const;

type Notice =
  | { kind: "no_rep"; text: string }
  | { kind: "set"; text: string }
  | { kind: "round"; round: number };

/** How the workout is ending, once it is. */
type Ending = "time" | "early" | "abandon";

/**
 * The workout itself: the clock, the camera counting, ±1, and the end.
 *
 * - The clock is derived from the server's start time (never stored).
 * - Reps are saved optimistically and queued when offline (useLogRep).
 * - Sounds are tones only; nothing is spoken.
 * - At 0:00 the workout is finished (after every queued rep), "Time!" shows,
 *   and the summary opens on its own 5 s after it's saved.
 */
export function LiveScreen({ workoutId }: { workoutId: string }) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const camera = useCamera(videoRef);
  const soundOn = useLiveWorkoutStore((s) => s.soundOn);
  // Debug tools (`?debug=1`). Null = off. A movement picked in the panel feeds
  // detection instead of the workout's, and then no rep is logged to the workout.
  const debug = useDebugMode();
  const debugPanelRef = useRef<DebugPanelHandle>(null);
  const [debugMovement, setDebugMovement] = useState<Movement | null>(null);

  const { workout, isPending, error, refetch, startedAtMs, finish, abandon } = useWorkout(workoutId);
  const [refused, setRefused] = useState<{ text: string } | null>(null);
  const onRefused = useCallback(
    (err: Error) => setRefused({ text: refusedRepText(err instanceof ApiError ? err.code : undefined) }),
    [],
  );
  const { logRep } = useLogRep(workoutId, { onRefused });
  const { undoLast } = useVoidRep(workoutId, { onRefused });
  const save = useSaveStatus(workoutId);

  const [ending, setEnding] = useState<Ending | null>(null);
  const [saved, setSaved] = useState(false);
  const [finishFailed, setFinishFailed] = useState(false);
  const [stopOpen, setStopOpen] = useState(false);
  const [busy, setBusy] = useState<"finish" | "abandon" | null>(null);
  // A new object each time, so the same message again restarts its timer.
  const [notice, setNotice] = useState<Notice | null>(null);

  const cap = workout?.timeCapSeconds ?? TIME_CAP_SECONDS;
  const { secondsLeft, isOver } = useCountdown(startedAtMs, cap);
  const started = startedAtMs !== null;
  const phase = countdownPhase(secondsLeft, started);
  const running = workout?.status === "in_progress";
  const counting = running && started && !isOver && ending === null;

  const totalReps = workout?.totalReps ?? 0;
  const next = nextMovement(totalReps);
  const override = isTestOverride(debug, debugMovement);
  const detectMovement = detectionMovement(next.movement, debug, debugMovement);
  const detectable = DETECTABLE_MOVEMENTS.includes(detectMovement);
  const summaryHref = `/workouts/${workoutId}/summary`;

  useWakeLock(running && !isOver);

  // A workout that isn't running belongs somewhere else (unless it's ending here).
  useEffect(() => {
    if (!workout || ending) return;
    if (workout.status === "setup") router.replace("/start");
    else if (workout.status === "abandoned") router.replace("/dashboard");
    else if (workout.status === "completed") router.replace(`/workouts/${workoutId}/summary`);
  }, [workout, ending, router, workoutId]);

  // Finish once (after every queued rep). Resolves true once saved; a failure
  // clears the run so it can be tried again.
  const finishRun = useRef<Promise<boolean> | null>(null);
  const finishOnce = useCallback(() => {
    finishRun.current ??= finish().then(
      () => {
        setSaved(true);
        return true;
      },
      () => {
        finishRun.current = null;
        setFinishFailed(true);
        return false;
      },
    );
    return finishRun.current;
  }, [finish]);
  const retryFinish = () => {
    setFinishFailed(false);
    void finishOnce();
  };
  // 0:00, noted during render (not in an effect), so "Time!" shows in the same
  // frame as 0:00. The stop dialog closes: the workout is over.
  if (running && isOver && ending === null) {
    setEnding("time");
    setStopOpen(false);
  }
  useEffect(() => {
    if (ending === "time") void finishOnce();
  }, [ending, finishOnce]);

  // Clock tones: 1 minute left, each of the last 10 seconds, 0:00. Only for
  // changes seen here, not for where the clock already was on arrival.
  const lastPhase = useRef<CountdownPhase | null>(null);
  const lastWhole = useRef<number | null>(null);
  const wholeLeft = Math.ceil(secondsLeft);
  useEffect(() => {
    if (startedAtMs === null) return;
    const prevPhase = lastPhase.current;
    const prevWhole = lastWhole.current;
    if (prevPhase === null) {
      // The first render after loading can show a stale clock: start from the real one.
      const real = Math.max(0, cap - (Date.now() - startedAtMs) / 1000);
      lastPhase.current = countdownPhase(real, true);
      lastWhole.current = Math.ceil(real);
      return;
    }
    lastPhase.current = phase;
    lastWhole.current = wholeLeft;
    if (phase !== prevPhase) {
      if (phase === "minute") playCue("one_minute", { sound: soundOn });
      if (phase === "over") playCue("time", { sound: soundOn });
    }
    if (phase === "final" && prevWhole !== wholeLeft) playCue("final_tick", { sound: soundOn });
  }, [startedAtMs, cap, phase, wholeLeft, soundOn]);

  // Messages on the camera card clear themselves.
  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), NOTICE_MS[notice.kind]);
    return () => window.clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    if (!refused) return;
    const id = window.setTimeout(() => setRefused(null), NOTICE_MS.refused);
    return () => window.clearTimeout(id);
  }, [refused]);

  const addRep = (source: RepSource, confidence?: number) => {
    if (!counting) return;
    const rep = logRep({ source, confidence });
    if (!rep) return;
    // From the cache, not this render: two quick taps each get their own total.
    const after = rep.totalAfter;
    const milestone = repMilestone(after);
    const cue: Cue =
      milestone === "round" ? "round_done" : milestone === "set" ? "set_done" : source === "camera" ? "rep" : "click";
    playCue(cue, { sound: soundOn });
    if (milestone === "round") {
      setNotice({ kind: "round", round: after / ROUND_REPS + 1 });
    } else if (milestone === "set") {
      const upNext = nextMovement(after);
      const done = nextMovement(after - 1);
      setNotice({ kind: "set", text: `✓ ${done.label} done · ${upNext.label.toLowerCase()} now` });
    } else if (notice?.kind === "no_rep") {
      setNotice(null);
    }
  };

  const removeRep = () => {
    if (!counting) return;
    if (undoLast()) playCue("click", { sound: soundOn });
  };

  const onEvent = (event: RepCounterEvent) => {
    // A rep from the set that just ended (the counter switches a frame later): ignore it.
    if (event.movement !== detectMovement) return;
    if (debug) {
      debugPanelRef.current?.logEvent(
        event.type === "RepDetected" ? `Rep (${Math.round(event.confidence * 100)}%)` : `No rep: ${event.reason}`,
      );
    }
    if (event.type === "RepDetected") {
      // Debug override: a test rep, only shown. Never logged to the workout.
      if (override) playCue("rep", { sound: soundOn });
      else addRep("camera", event.confidence);
    } else {
      setNotice({ kind: "no_rep", text: NO_REP_TEXT[event.reason] });
      playCue("no_rep", { sound: soundOn });
    }
  };

  const detecting = camera.state === "ready" && counting && detectable;
  const debugTaps: Pick<Parameters<typeof useLiveDetection>[0], "onReadout" | "onWhy" | "onFrameTap"> = debug
    ? {
        onReadout: (text) => debugPanelRef.current?.setReadout(text),
        onWhy: (text) => debugPanelRef.current?.setWhy(text),
        onFrameTap: (landmarks, timestampMs, world, aspectRatio) =>
          debugPanelRef.current?.tap(landmarks, timestampMs, world, aspectRatio),
      }
    : {};

  const { pose, hint, overlayRef } = useLiveDetection({
    videoRef,
    enabled: detecting,
    movement: detectMovement,
    onEvent,
    ...debugTaps,
  });

  const turnOnCamera = () => {
    unlockAudio();
    void camera.start();
  };

  const finishEarly = async () => {
    setBusy("finish");
    setEnding("early");
    // Offline the finish waits in the queue with the reps; the summary still opens.
    if (!save.online) {
      void finishOnce();
      router.replace(summaryHref);
      return;
    }
    if (await finishOnce()) {
      router.replace(summaryHref);
      return;
    }
    setFinishFailed(false);
    setBusy(null);
    setEnding(null);
    setStopOpen(false);
    setRefused({ text: "Couldn't finish the workout. Try again." });
  };

  const abandonWorkout = async () => {
    setBusy("abandon");
    setEnding("abandon");
    // Offline the abandon waits in the queue (it would never answer): go now, it's sent later.
    if (!save.online) {
      void abandon().catch(() => undefined);
      router.replace("/dashboard");
      return;
    }
    try {
      await abandon();
      router.replace("/dashboard");
    } catch {
      setBusy(null);
      setEnding(null);
      setStopOpen(false);
      setRefused({ text: "Couldn't abandon the workout. Try again." });
    }
  };

  if (!workout && isPending) {
    return (
      <Centered>
        <p className="text-[17px] text-secondary">Getting your workout…</p>
      </Centered>
    );
  }
  // A failed refetch keeps the workout already loaded (e.g. offline mid-workout).
  if (!workout) {
    const missing = error instanceof ApiError && error.code === "not_found";
    return (
      <Centered>
        <p className="text-h2 text-text">{missing ? "We couldn't find this workout." : "Couldn't load your workout."}</p>
        {missing ? null : (
          <button
            type="button"
            onClick={() => void refetch()}
            className="h-12 rounded-full bg-accent px-6 text-body text-primary active:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
          >
            Try again
          </button>
        )}
        <Link href="/dashboard" className="flex min-h-11 items-center text-body text-accent underline underline-offset-4">
          Back to Home
        </Link>
      </Centered>
    );
  }
  // Not running and not ending here: the effect above is sending it elsewhere.
  if (!running && !ending) return <Centered>{null}</Centered>;

  // The line at the bottom of the camera card.
  const message = (() => {
    if (!counting) return null;
    if (notice?.kind === "no_rep") return { text: notice.text, tone: "bad" as const };
    if (notice?.kind === "set") return { text: notice.text, tone: "good" as const };
    if (!detectable) return { text: `Count ${next.label.toLowerCase()} with +1`, tone: "neutral" as const };
    if (pose.status === "loading") return { text: "Getting ready…", tone: "neutral" as const };
    if (pose.status === "error") return { text: "Body tracking didn't load. Count with +1.", tone: "bad" as const };
    const text = hint ? HINT_TEXT[hint] : undefined;
    if (text) return { text, tone: "neutral" as const };
    // Reps made offline wait on this phone; say so, since there's no status bar.
    if (!save.online) return { text: "Offline · reps saved on this phone", tone: "neutral" as const };
    return null;
  })();

  return (
    <div className="relative flex h-full flex-col bg-primary">
      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">Cindy in progress</h1>
        {/* The camera runs under the card's rounded top corners. */}
        <div className="relative -mb-2 flex min-h-0 flex-1 flex-col pt-[env(safe-area-inset-top)]">
          <CameraView
            videoRef={videoRef}
            state={camera.state}
            facingMode={camera.facingMode}
            canSwitch={false}
            started
            repFlash={false}
            showGuide={false}
            onStart={turnOnCamera}
            onSwitch={() => undefined}
            idleContent={<CameraPaused onTurnOn={turnOnCamera} />}
            overlay={<SkeletonOverlay ref={overlayRef} mirrored={camera.facingMode === "user"} />}
            message={refused ? null : message}
            messageVariant="tint"
            bottomInset={MESSAGE_LIFT}
            className="min-h-0 rounded-none"
            finishedOverlay={
              notice?.kind === "round" ? (
                <div className="text-center">
                  <p className="text-[64px] leading-none">Round {notice.round}</p>
                  <p className="mt-2 text-body text-secondary">
                    {notice.round - 1} {notice.round - 1 === 1 ? "round" : "rounds"} done · {ROUND[0]!.label.toLowerCase()} next
                  </p>
                </div>
              ) : undefined
            }
          />
          {debug ? (
            <DebugPanel
              handleRef={debugPanelRef}
              movement={detectMovement}
              override={override}
              detecting={detecting}
              onMovementChange={setDebugMovement}
              onClearOverride={() => setDebugMovement(null)}
            />
          ) : null}
          {/* Without a live camera CameraView shows no status line; the offline note still matters. */}
          {!refused && counting && camera.state !== "ready" && !save.online ? (
            <p
              aria-live="polite"
              style={{ bottom: 12 + MESSAGE_LIFT }}
              className="absolute inset-x-[25px] z-10 flex min-h-9 items-center justify-center rounded-md bg-accent-tint px-3 py-1.5 text-center text-h2 text-accent"
            >
              Offline · reps saved on this phone
            </p>
          ) : null}
          {refused ? (
            <p
              role="alert"
              style={{ bottom: 12 + MESSAGE_LIFT }}
              className="absolute inset-x-[25px] z-10 flex min-h-9 items-center justify-center rounded-md bg-primary px-3 py-1.5 text-center text-body text-text"
            >
              {refused.text}
            </p>
          ) : null}
        </div>

        <LivePanel
          next={next}
          secondsLeft={secondsLeft}
          warning={phase === "minute" ? "1 minute left" : phase === "final" ? `${WARNING_SECONDS.final} seconds left` : null}
          canAdd={counting}
          canRemove={counting && totalReps > 0}
          canStop={counting}
          onAdd={() => addRep("manual")}
          onRemove={removeRep}
          onStop={() => setStopOpen(true)}
        />
      </main>

      {ending === "time" ? (
        <TimeUpOverlay
          totalReps={totalReps}
          saved={saved}
          failed={finishFailed}
          onRetry={retryFinish}
          onContinue={() => router.replace(summaryHref)}
        />
      ) : null}

      <StopDialog
        open={stopOpen}
        onOpenChange={(open) => busy === null && setStopOpen(open)}
        busy={busy}
        onFinish={() => void finishEarly()}
        onAbandon={() => void abandonWorkout()}
      />

      {/* Phones turned sideways: ask to rotate back (portrait only for now). */}
      <div className="absolute inset-0 z-60 hidden flex-col items-center justify-center gap-3 bg-primary text-center sideways:flex">
        <Smartphone size={36} className="text-accent" />
        <p className="text-h2 text-text">Turn your phone upright</p>
        <p className="text-body text-secondary">CindyScore works in portrait for now.</p>
      </div>
    </div>
  );
}

/** Shown on the camera card when the camera is off mid-workout (e.g. after a refresh or switching apps). */
function CameraPaused({ onTurnOn }: { onTurnOn: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <span aria-hidden className="grid size-12 place-items-center rounded-full bg-surface">
        <CameraOff size={22} strokeWidth={1.75} />
      </span>
      <p className="text-h2">Camera paused</p>
      <p className="max-w-[260px] text-[15px] text-secondary">The clock keeps running. Count with +1 until it&apos;s back.</p>
      <button
        type="button"
        onClick={onTurnOn}
        className="mt-1 h-12 rounded-full bg-surface px-6 text-body text-text active:bg-surface focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
      >
        Turn on camera
      </button>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <main className="flex h-full flex-col items-center justify-center gap-4 bg-primary px-6 text-center">{children}</main>;
}
