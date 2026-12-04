"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { SkeletonOverlayHandle } from "@/components/skeleton-overlay";
import type { Movement } from "@/lib/cindy";
import type { Landmark } from "@/lib/pose/geometry";
import type { RepCounterEvent, RepHint } from "@/lib/pose/rep-counter";
import { usePoseLandmarker } from "./use-pose-landmarker";
import { useRepCounter } from "./use-rep-counter";

/**
 * Camera frames → MediaPipe → rep counter → events, plus the skeleton overlay.
 * Per-frame work stays in refs; React only re-renders when the hint changes.
 */
export function useLiveDetection({
  videoRef,
  enabled,
  movement,
  onEvent,
  onReadout,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  enabled: boolean;
  movement: Movement;
  onEvent: (event: RepCounterEvent) => void;
  /** Optional per-frame readout of the measured values (write to the DOM directly, not state). */
  onReadout?: (readout: string) => void;
}) {
  const overlayRef = useRef<SkeletonOverlayHandle>(null);
  const [hint, setHint] = useState<RepHint | null>(null);
  const { pushFrame, reset } = useRepCounter(movement, onEvent);
  const onReadoutRef = useRef(onReadout);
  useLayoutEffect(() => {
    onReadoutRef.current = onReadout;
  });

  const onFrame = useCallback(
    (landmarks: Landmark[] | null, timestampMs: number, aspectRatio: number) => {
      const snap = pushFrame(landmarks, timestampMs, aspectRatio);
      setHint(snap.hint); // same value → React skips the re-render
      onReadoutRef.current?.(snap.readout);
      const video = videoRef.current;
      overlayRef.current?.draw(
        landmarks,
        { width: video?.videoWidth ?? 0, height: video?.videoHeight ?? 0 },
        snap.phase !== "searching",
      );
    },
    [pushFrame, videoRef],
  );

  const pose = usePoseLandmarker(videoRef, enabled, onFrame);

  useEffect(() => {
    if (enabled) return;
    overlayRef.current?.clear();
    reset();
  }, [enabled, reset]);

  // Clear the hint when detection turns off, so re-enabling never shows an old one.
  useEffect(() => {
    if (!enabled) return;
    return () => setHint(null);
  }, [enabled]);

  return { pose, hint, overlayRef, reset };
}
