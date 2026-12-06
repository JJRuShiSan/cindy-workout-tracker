"use client";

import { CameraOff, Smartphone } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CameraView } from "@/components/camera-view";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { Countdown, countdownPhase, TimeProgress, type CountdownPhase } from "@/components/countdown";
import { ScoreBadge } from "@/components/score-badge";
import { SkeletonOverlay } from "@/components/skeleton-overlay";
import { StepStrip } from "@/components/step-strip";
import { useCamera } from "@/hooks/use-camera";
import { useCountdown } from "@/hooks/use-countdown";
import { useLiveDetection } from "@/hooks/use-live-detection";
import { useLogRep, useVoidRep } from "@/hooks/use-log-rep";
import { useSaveStatus } from "@/hooks/use-save-status";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { useWorkout } from "@/hooks/use-workout";
import { ApiError } from "@/lib/api/client";
import { playCue, unlockAudio, type Cue } from "@/lib/audio";
import { formatScore, nextMovement, repMilestone, ROUND, ROUND_REPS, TIME_CAP_SECONDS, toScore } from "@/lib/cindy";
import { DETECTABLE_MOVEMENTS } from "@/lib/pose/movements";
import type { RepCounterEvent } from "@/lib/pose/rep-counter";
import { HINT_TEXT, NO_REP_TEXT, refusedRepText } from "@/lib/rep-messages";
import { useLiveWorkoutStore } from "@/stores/live-workout.store";
import type { RepSource } from "@/types/api";
import { CountRow } from "./count-row";
import { LiveTopBar } from "./live-top-bar";
import { TimeUpOverlay } from "./time-up-overlay";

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
  const setSoundOn = useLiveWorkoutStore((s) => s.setSoundOn);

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
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirm, setConfirm] = useState<"finish" | "abandon" | null>(null);
  const [busy, setBusy] = useState(false);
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
  const stepIndex = ROUND.findIndex((s) => s.movement === next.movement);
  const score = toScore(totalReps);
  const detectable = DETECTABLE_MOVEMENTS.includes(next.movement);
  const summaryHref = `/workouts/${workoutId}/summary?from=live`;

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
  // frame as 0:00. Any open menu or sheet closes: the workout is over.
  if (running && isOver && ending === null) {
    setEnding("time");
    setMenuOpen(false);
    setConfirm(null);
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
    if (event.movement !== next.movement) return;
    if (event.type === "RepDetected") {
      addRep("camera", event.confidence);
    } else {
      setNotice({ kind: "no_rep", text: NO_REP_TEXT[event.reason] });
      playCue("no_rep", { sound: soundOn });
    }
  };

  const { pose, hint, overlayRef } = useLiveDetection({
    videoRef,
    enabled: camera.state === "ready" && counting && detectable,
    movement: next.movement,
    onEvent,
  });

  const turnOnCamera = () => {
    unlockAudio();
    void camera.start();
  };

  const finishEarly = async () => {
    setBusy(true);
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
    setBusy(false);
    setEnding(null);
    setConfirm(null);
    setRefused({ text: "Couldn't finish the workout. Try again." });
  };

  const abandonWorkout = async () => {
    setBusy(true);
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
      setBusy(false);
      setEnding(null);
      setConfirm(null);
      setRefused({ text: "Couldn't abandon the workout. Try again." });
    }
  };

  if (!workout && isPending) {
    return (
      <Centered>
        <p className="text-[17px] text-muted">Getting your workout…</p>
      </Centered>
    );
  }
  // A failed refetch keeps the workout already loaded (e.g. offline mid-workout).
  if (!workout) {
    const missing = error instanceof ApiError && error.code === "not_found";
    return (
      <Centered>
        <p className="text-xl font-bold text-ink-strong">{missing ? "We couldn't find this workout." : "Couldn't load your workout."}</p>
        {missing ? null : (
          <button
            type="button"
            onClick={() => void refetch()}
            className="h-12 rounded-full bg-accent px-6 text-base font-bold text-ink-strong active:bg-accent-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
          >
            Try again
          </button>
        )}
        <Link href="/dashboard" className="flex min-h-11 items-center text-base font-bold text-accent-text underline underline-offset-4">
          Back to Dashboard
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
    return text ? { text, tone: "neutral" as const } : null;
  })();

  return (
    <div className="relative flex h-full flex-col bg-paper">
      <LiveTopBar
        scaling={workout.scaling}
        online={save.online}
        waiting={save.waiting}
        menuOpen={menuOpen}
        onMenuOpenChange={setMenuOpen}
        soundOn={soundOn}
        onSoundChange={setSoundOn}
        onFinishEarly={() => {
          setMenuOpen(false);
          setConfirm("finish");
        }}
        onAbandon={() => {
          setMenuOpen(false);
          setConfirm("abandon");
        }}
        menuDisabled={!counting}
      />

      <main className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 short:gap-2 short:pt-2">
        <section className="shrink-0 space-y-2" aria-label="Clock">
          <div className="flex items-end justify-between">
            <Countdown secondsLeft={secondsLeft} phase={phase} />
            <ScoreBadge totalReps={totalReps} />
          </div>
          <TimeProgress fraction={1 - secondsLeft / cap} phase={phase} />
          <p className="text-sm text-muted tiny:hidden">
            <span className="font-bold text-ink">Round {next.round}</span> · {score.rounds} {score.rounds === 1 ? "round" : "rounds"} +{" "}
            {score.extraReps} {score.extraReps === 1 ? "rep" : "reps"}
          </p>
        </section>

        <div className="relative flex min-h-0 flex-1 flex-col">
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
            message={message}
            finishedOverlay={
              notice?.kind === "round" ? (
                <div className="text-center">
                  <p className="text-[64px] font-bold leading-none tracking-[-0.03em]">Round {notice.round}</p>
                  <p className="mt-2 text-[17px] text-surface/85">
                    {notice.round - 1} {notice.round - 1 === 1 ? "round" : "rounds"} done · {ROUND[0]!.label.toLowerCase()} next
                  </p>
                </div>
              ) : undefined
            }
          />
          {refused ? (
            <p
              role="alert"
              className="absolute inset-x-3 bottom-3 z-10 rounded-2xl bg-ink-strong px-4 py-3 text-center text-[15px] font-medium text-surface"
            >
              {refused.text}
            </p>
          ) : null}
        </div>

        <div className="shrink-0">
          <StepStrip activeIndex={stepIndex} started />
        </div>

        <CountRow
          next={next}
          canAdd={counting}
          canRemove={counting && totalReps > 0}
          onAdd={() => addRep("manual")}
          onRemove={removeRep}
        />
      </main>

      {ending === "time" ? <TimeUpOverlay
          totalReps={totalReps}
          saved={saved}
          failed={finishFailed}
          onRetry={retryFinish}
          onContinue={() => router.replace(summaryHref)}
        /> : null}

      <ConfirmSheet
        open={confirm === "finish"}
        onOpenChange={(open) => !open && !busy && setConfirm(null)}
        title="Finish now?"
        description={`Your score so far is ${formatScore(totalReps)}. Next you can check your reps.`}
        confirmLabel="Finish"
        cancelLabel="Keep going"
        tone="accent"
        busy={busy}
        onConfirm={() => void finishEarly()}
      />
      <ConfirmSheet
        open={confirm === "abandon"}
        onOpenChange={(open) => !open && !busy && setConfirm(null)}
        title="Abandon this workout?"
        description="It won't count towards your records."
        confirmLabel="Abandon"
        cancelLabel="Keep going"
        busy={busy}
        onConfirm={() => void abandonWorkout()}
      />

      {/* Phones turned sideways: ask to rotate back (portrait only for now). */}
      <div className="absolute inset-0 z-[60] hidden flex-col items-center justify-center gap-3 bg-paper text-center sideways:flex">
        <Smartphone size={36} strokeWidth={1.5} className="text-accent" aria-hidden />
        <p className="text-lg font-bold text-ink-strong">Turn your phone upright</p>
        <p className="text-[15px] text-muted">CindyTracker works in portrait for now.</p>
      </div>
    </div>
  );
}

/** Shown on the camera card when the camera is off mid-workout (e.g. after a refresh or switching apps). */
function CameraPaused({ onTurnOn }: { onTurnOn: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <span aria-hidden className="grid size-12 place-items-center rounded-full bg-white/10">
        <CameraOff size={22} strokeWidth={1.75} />
      </span>
      <p className="text-xl font-bold">Camera paused</p>
      <p className="max-w-[260px] text-[15px] text-surface/80">The clock keeps running. Count with +1 until it&apos;s back.</p>
      <button
        type="button"
        onClick={onTurnOn}
        className="mt-1 h-12 rounded-full bg-surface px-6 text-base font-bold text-ink-strong active:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night"
      >
        Turn on camera
      </button>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <main className="flex h-full flex-col items-center justify-center gap-4 bg-paper px-6 text-center">{children}</main>;
}
