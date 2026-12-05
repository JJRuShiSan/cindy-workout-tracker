"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { SkeletonOverlayHandle } from "@/components/skeleton-overlay";
import { checkFraming, framingChecks, type FramingStatus } from "@/lib/pose/framing";
import type { Landmark } from "@/lib/pose/geometry";
import { FRAMING } from "@/lib/pose/movements";
import { usePoseLandmarker } from "./use-pose-landmarker";

export interface FramingResult {
  status: FramingStatus | null;
  wholeBody: boolean;
  /** Hands have been seen up at the bar since the camera turned on. */
  barSeen: boolean;
}

const EMPTY: FramingResult = { status: null, wholeBody: false, barSeen: false };
const keyOf = (r: FramingResult) => `${r.status?.ok ? "ok" : (r.status?.reason ?? "-")}|${r.wholeBody}|${r.barSeen}`;

/**
 * Camera frames → pose → "is the whole body (and the bar) in view?", plus the
 * skeleton overlay. Per-frame data stays in refs; React only re-renders when
 * the result changes and has held for a few frames.
 */
export function useFramingCheck(videoRef: RefObject<HTMLVideoElement | null>, enabled: boolean) {
  const overlayRef = useRef<SkeletonOverlayHandle>(null);
  const [result, setResult] = useState<FramingResult>(EMPTY);
  const barSeen = useRef(false);
  const pending = useRef({ key: "", frames: 0 });

  const onFrame = useCallback(
    (landmarks: Landmark[] | null) => {
      const checks = framingChecks(landmarks);
      if (checks.handsUp && checks.wholeBody) barSeen.current = true;
      const next: FramingResult = {
        status: checkFraming(landmarks, { requireBar: true, barSeen: barSeen.current }),
        wholeBody: checks.wholeBody,
        barSeen: barSeen.current,
      };
      const key = keyOf(next);
      pending.current = key === pending.current.key ? { key, frames: pending.current.frames + 1 } : { key, frames: 1 };
      if (pending.current.frames === FRAMING.stableFrames) setResult(next);

      const video = videoRef.current;
      overlayRef.current?.draw(
        landmarks,
        { width: video?.videoWidth ?? 0, height: video?.videoHeight ?? 0 },
        next.status?.ok ?? false,
      );
    },
    [videoRef],
  );

  const pose = usePoseLandmarker(videoRef, enabled, onFrame);

  // Turning off clears the overlay; the next session starts fresh.
  useEffect(() => {
    if (enabled) return;
    overlayRef.current?.clear();
    barSeen.current = false;
    pending.current = { key: "", frames: 0 };
    return undefined;
  }, [enabled]);
  useEffect(() => {
    if (!enabled) return;
    return () => setResult(EMPTY);
  }, [enabled]);

  return { pose, framing: result, overlayRef };
}
