"use client";

import { Camera, CameraOff, RefreshCw, SwitchCamera } from "@/components/icons";
import type { ReactNode, RefObject } from "react";
import type { CameraState, FacingMode } from "@/hooks/use-camera";
import { cn } from "@/lib/utils";

interface CameraViewProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  state: CameraState;
  facingMode: FacingMode;
  canSwitch: boolean;
  started: boolean;
  repFlash: boolean;
  onStart: () => void;
  onSwitch: () => void;
  /** Drawn over the video (e.g. the skeleton canvas). */
  overlay?: ReactNode;
  /** Status line at the bottom of the card while the camera is on. */
  message?: { text: string; tone: "neutral" | "good" | "bad" } | null;
  /** Shown over the video when the workout is over. */
  finishedOverlay?: ReactNode;
  /** Replaces the default "Turn on camera" block while the camera is off. */
  idleContent?: ReactNode;
  /** The dashed "Fit your whole body here" guide. Default: on before the start. */
  showGuide?: boolean;
  /** Green border: the framing check passed. */
  framed?: boolean;
  /** Space (px) kept clear at the bottom for something drawn over the card. */
  bottomInset?: number;
  /** "tint": the Figma status line (accent-tint bar, accent text). */
  messageVariant?: "default" | "tint";
  className?: string;
}

const MESSAGES: Partial<Record<CameraState, { title: string; body: string }>> = {
  denied: {
    title: "Camera blocked",
    body: "Allow camera access in your browser's site settings, then try again. You can still count with +1.",
  },
  insecure: {
    title: "Camera needs HTTPS",
    body: "Open the app over https:// (or localhost). You can still count with +1.",
  },
  unavailable: { title: "No camera found", body: "You can still count with +1." },
  in_use: {
    title: "Camera is busy",
    body: "Another app is using it. Close that app, then try again.",
  },
  error: { title: "Camera didn't start", body: "Try again. You can still count with +1." },
};

/** Live camera card. Video frames never leave this element (no upload). */
export function CameraView({
  videoRef,
  state,
  facingMode,
  canSwitch,
  started,
  repFlash,
  onStart,
  onSwitch,
  overlay,
  message: status,
  finishedOverlay,
  idleContent,
  showGuide,
  framed = false,
  bottomInset = 0,
  messageVariant = "default",
  className,
}: CameraViewProps) {
  const live = state === "ready";
  const guide = showGuide ?? !started;
  const message = MESSAGES[state];

  return (
    <section
      aria-label="Camera"
      className={cn(
        "relative min-h-[160px] flex-1 overflow-hidden rounded-md bg-camera ring-0 ring-accent transition-shadow duration-300",
        (repFlash || framed) && "ring-4",
        className,
      )}
    >
      {/* Always mounted so the stream can attach before it becomes visible. */}
      <video
        ref={videoRef}
        muted
        playsInline
        autoPlay
        aria-hidden
        className={cn(
          "absolute inset-0 h-full w-full object-cover transition-opacity duration-300",
          live ? "opacity-100" : "opacity-0",
          facingMode === "user" && "-scale-x-100",
        )}
      />

      {live ? overlay : null}

      {/* Status pill */}
      <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-scrim px-3 py-1.5 text-caption text-text">
        <span className={cn("h-2 w-2 rounded-full", live ? "bg-accent" : "bg-surface")} aria-hidden />
        {live ? "Camera on" : "Camera off"}
      </div>

      {live && canSwitch ? (
        <button
          type="button"
          onClick={onSwitch}
          aria-label="Switch camera"
          className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-scrim text-text active:bg-scrim"
        >
          <SwitchCamera size={20} aria-hidden />
        </button>
      ) : null}

      {/* Before the start: a faint full-body guide (a framing hint, not detection). */}
      {live && guide ? (
        <div style={{ bottom: 56 + bottomInset }} className="pointer-events-none absolute inset-x-[22%] top-14 flex items-end justify-center rounded-[40%_40%_24px_24px] border-2 border-dashed border-secondary">
          <span className="mb-3 rounded-full bg-scrim px-3 py-1 text-caption text-text">
            Fit your whole body here
          </span>
        </div>
      ) : null}

      {live && status && !finishedOverlay ? (
        <p
          aria-live="polite"
          style={{ bottom: 12 + bottomInset }}
          className={cn(
            messageVariant === "tint"
              ? "absolute inset-x-[25px] flex min-h-9 items-center justify-center rounded-md bg-accent-tint px-3 py-1.5 text-center text-h2 text-accent"
              : cn(
                  "absolute inset-x-3 rounded-md px-3 py-2 text-center text-[15px]  transition-colors",
                  status.tone === "bad" && "bg-accent text-primary",
                  status.tone === "good" && "bg-accent text-primary",
                  status.tone === "neutral" && "bg-scrim text-text",
                ),
          )}
        >
          {status.text}
        </p>
      ) : null}

      {/* Idle / requesting / error states */}
      {!live ? (
        <div style={{ paddingBottom: Math.max(0, bottomInset) }} className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-text">
          {state === "idle" && idleContent ? (
            idleContent
          ) : state === "idle" ? (
            <>
              <Camera size={32} strokeWidth={1.5} aria-hidden />
              <button
                type="button"
                onClick={onStart}
                className="h-12 rounded-full bg-surface px-6 text-body text-text active:bg-surface"
              >
                Turn on camera
              </button>
              <p className="text-[15px] text-secondary">Video stays on this phone</p>
            </>
          ) : state === "requesting" ? (
            <>
              <Camera size={32} strokeWidth={1.5} aria-hidden />
              <p className="text-[15px]">Waiting for permission…</p>
            </>
          ) : message ? (
            <>
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-tint text-accent">
                <CameraOff size={24} aria-hidden />
              </span>
              <p className="text-h2">{message.title}</p>
              <p className="max-w-[280px] text-[15px] text-secondary">{message.body}</p>
              {state !== "unavailable" && state !== "insecure" ? (
                <button
                  type="button"
                  onClick={onStart}
                  className="mt-1 flex h-11 items-center gap-2 rounded-full bg-surface px-5 text-[15px] text-text active:bg-surface"
                >
                  <RefreshCw size={16} aria-hidden /> Try again
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}

      {finishedOverlay ? (
        <div className={cn("absolute inset-0 flex flex-col items-center justify-center text-text", live ? "bg-scrim" : "bg-primary")}>
          {finishedOverlay}
        </div>
      ) : null}
    </section>
  );
}
