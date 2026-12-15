"use client";

import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { Landmark } from "@/lib/pose/geometry";

const WASM_PATH = "/models/wasm";
const MODEL_PATH = "/models/pose_landmarker_lite.task";

export type PoseStatus = "idle" | "loading" | "ready" | "error";

export type PoseFrameHandler = (
  landmarks: Landmark[] | null,
  timestampMs: number,
  aspectRatio: number,
  /** MediaPipe's 3D world landmarks (metres), for the debug recorder. Null when no person. */
  worldLandmarks: Landmark[] | null,
) => void;

/**
 * Loads MediaPipe Pose Landmarker (self-hosted in /models) and runs it on every
 * new video frame while `enabled`. Results go straight to `onFrame`; nothing is
 * stored in React state per frame. Frames never leave the device.
 */
export function usePoseLandmarker(
  videoRef: RefObject<HTMLVideoElement | null>,
  enabled: boolean,
  onFrame: PoseFrameHandler,
): { status: PoseStatus; error: string | null } {
  const [status, setStatus] = useState<PoseStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const onFrameRef = useRef(onFrame);
  useLayoutEffect(() => {
    onFrameRef.current = onFrame;
  });

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let landmarker: PoseLandmarker | null = null;
    let frameHandle = 0;
    let lastVideoTime = -1;

    const tick = () => {
      if (cancelled || !landmarker) return;
      const video = videoRef.current;
      if (video && video.readyState >= 2 && video.videoWidth > 0 && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const timestamp = performance.now();
        const result = landmarker.detectForVideo(video, timestamp);
        onFrameRef.current(
          result.landmarks[0] ?? null,
          timestamp,
          video.videoWidth / video.videoHeight,
          result.worldLandmarks[0] ?? null,
        );
      }
      frameHandle = requestAnimationFrame(tick);
    };

    (async () => {
      setStatus("loading");
      setError(null);
      try {
        const head = await fetch(MODEL_PATH, { method: "HEAD" });
        if (!head.ok) throw new Error("Pose model is missing. Run `npm run pose:model`.");

        const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
        const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
        const create = (delegate: "GPU" | "CPU") =>
          PoseLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MODEL_PATH, delegate },
            runningMode: "VIDEO",
            numPoses: 1,
          });
        // GPU is much faster; fall back to CPU where WebGL isn't available.
        const instance = await create("GPU").catch(() => create("CPU"));

        if (cancelled) {
          instance.close();
          return;
        }
        landmarker = instance;
        setStatus("ready");
        frameHandle = requestAnimationFrame(tick);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Couldn't load pose detection.");
        setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameHandle);
      landmarker?.close();
      // Back to idle, so re-enabling never flashes the previous run's status or error.
      setStatus("idle");
      setError(null);
    };
  }, [enabled, videoRef]);

  return { status, error };
}
