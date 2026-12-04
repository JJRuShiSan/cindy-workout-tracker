"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { SkeletonOverlayHandle } from "@/components/skeleton-overlay";
import type { Movement } from "@/lib/cindy";
import type { Landmark } from "@/lib/pose/geometry";
import type { RepCounterEvent, RepHint } from "@/lib/pose/rep-counter";
import { usePoseLandmarker } from "./use-pose-landmarker";
import { useRepCounter } from "./use-rep-counter";

export interface LiveAngles {
  elbow: number | null;
  body: number | null;
}

/**
 * Camera frames → MediaPipe → rep counter → events, plus the skeleton overlay.
 * Per-frame work stays in refs; React only re-renders when the hint changes.
 */
export function useLiveDetection({
  videoRef,
  enabled,
  movement,
  onEvent,
  onAngles,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  enabled: boolean;
  movement: Movement;
  onEvent: (event: RepCounterEvent) => void;
  /** Optional per-frame angle readout (write to the DOM directly, not state). */
  onAngles?: (angles: LiveAngles) => void;
}) {
  const overlayRef = useRef<SkeletonOverlayHandle>(null);
  const [hint, setHint] = useState<RepHint | null>(null);
  const { pushFrame, reset } = useRepCounter(movement, onEvent);
  const onAnglesRef = useRef(onAngles);
  onAnglesRef.current = onAngles;

  const onFrame = useCallback(
    (landmarks: Landmark[] | null, timestampMs: number, aspectRatio: number) => {
      const snap = pushFrame(landmarks, timestampMs, aspectRatio);
      setHint(snap.hint); // same value → React skips the re-render
      onAnglesRef.current?.({ elbow: snap.elbowAngle, body: snap.bodyAngle });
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
    setHint(null);
    reset();
  }, [enabled, reset]);

  return { pose, hint, overlayRef, reset };
}
