"use client";

import { useEffect, useState, type RefObject } from "react";
import { CameraView } from "@/components/camera-view";
import { SkeletonOverlay } from "@/components/skeleton-overlay";
import type { useCamera } from "@/hooks/use-camera";
import { useLiveDetection } from "@/hooks/use-live-detection";
import { playCue } from "@/lib/audio";
import { ROUND, type Movement } from "@/lib/cindy";
import type { NoRepReason, RepCounterEvent } from "@/lib/pose/rep-counter";
import { HINT_TEXT, NO_REP_TEXT } from "@/lib/rep-messages";
import { cn } from "@/lib/utils";

const FLASH_MS = 300;
const NO_REP_MS = 1500;

/**
 * Practice one movement: the camera counts, ±1 fixes it. No clock, nothing
 * saved. The measured angles are kept for developers and not shown here.
 */
export function PracticePanel({
  movement,
  videoRef,
  camera,
  soundOn,
  onTurnOnCamera,
}: {
  movement: Movement;
  videoRef: RefObject<HTMLVideoElement | null>;
  camera: ReturnType<typeof useCamera>;
  soundOn: boolean;
  onTurnOnCamera: () => void;
}) {
  const [count, setCount] = useState(0);
  const [flash, setFlash] = useState<"plus" | "minus" | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [noRep, setNoRep] = useState<NoRepReason | null>(null);
  const label = ROUND.find((s) => s.movement === movement)?.label ?? "";

  const bump = (delta: 1 | -1) => {
    setCount((n) => Math.max(0, n + delta));
    setFlash(delta > 0 ? "plus" : "minus");
    setFlashKey((k) => k + 1);
  };

  const onEvent = (event: RepCounterEvent) => {
    if (event.type === "RepDetected") {
      setNoRep(null);
      bump(1);
      playCue("rep", { sound: soundOn });
    } else {
      setNoRep(event.reason);
      setFlashKey((k) => k + 1);
      playCue("no_rep", { sound: soundOn });
    }
  };

  const { pose, hint, overlayRef } = useLiveDetection({
    videoRef,
    enabled: camera.state === "ready",
    movement,
    onEvent,
  });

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

  const message = (() => {
    if (noRep) return { text: NO_REP_TEXT[noRep], tone: "bad" as const };
    if (pose.status === "loading") return { text: "Getting ready…", tone: "neutral" as const };
    if (pose.status === "error") return { text: "Body tracking didn't load. Count with +1.", tone: "bad" as const };
    if (flash === "plus") return { text: "Good rep", tone: "good" as const };
    const text = hint ? HINT_TEXT[hint] : undefined;
    return text ? { text, tone: "neutral" as const } : null;
  })();

  return (
    <>
      <section className="flex shrink-0 items-end justify-between" aria-label="Practice count">
        <div>
          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-muted">Practice · {label}</p>
          <p
            key={flashKey}
            aria-live="polite"
            className={cn(
              "text-[72px] font-bold leading-none tracking-[-0.04em] tabular-nums text-ink-strong short:text-[56px]",
              flash === "plus" && "animate-pop motion-reduce:animate-none",
            )}
          >
            {count}
          </p>
        </div>
        <div className="pb-1 text-right">
          <span className="inline-flex h-7 items-center rounded-full bg-sunken px-3 text-[13px] font-bold text-ink">Not saved</span>
          <p className="mt-1.5 text-[13px] text-muted">No clock. Just try it.</p>
        </div>
      </section>

      <CameraView
        videoRef={videoRef}
        state={camera.state}
        facingMode={camera.facingMode}
        canSwitch={camera.canSwitch}
        started
        repFlash={flash === "plus"}
        onStart={onTurnOnCamera}
        onSwitch={() => void camera.switchCamera()}
        overlay={<SkeletonOverlay ref={overlayRef} mirrored={camera.facingMode === "user"} />}
        message={message}
      />

      <div
        className={cn(
          "flex h-[84px] shrink-0 items-center justify-between gap-2 rounded-[20px] px-2 transition-colors duration-300 short:h-[76px]",
          flash === "plus" ? "bg-success-tint" : flash === "minus" ? "bg-sunken" : "bg-transparent",
        )}
      >
        <CountButton label="Remove one rep" onClick={() => bump(-1)} disabled={count === 0}>
          −1
        </CountButton>
        <p className="text-center text-[15px] font-medium text-muted">
          {camera.state === "ready" ? "Counted by camera" : "Turn on the camera"}
          <br />
          <span className="font-normal">or fix it with ±1</span>
        </p>
        <CountButton label="Add one rep" onClick={() => bump(1)}>
          +1
        </CountButton>
      </div>
    </>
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
      className="flex h-16 w-[72px] shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-[28px] font-medium text-ink transition active:scale-95 active:bg-sunken disabled:opacity-40 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {children}
    </button>
  );
}
