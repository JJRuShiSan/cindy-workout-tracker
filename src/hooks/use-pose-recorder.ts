"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Landmark } from "@/lib/pose/geometry";
import {
  createRecorder,
  DEFAULT_MAX_RECORDING_MS,
  type Recorder,
  type Recording,
  type RecordingMeta,
} from "@/lib/pose/recording";

/** How often the frame counter on screen may change (ms): about 4 times a second. */
const COUNTER_UPDATE_MS = 250;

export interface PoseRecorderState {
  recording: boolean;
  frames: number;
  seconds: number;
  /** The cap stopped the recording. */
  full: boolean;
}

const IDLE: PoseRecorderState = { recording: false, frames: 0, seconds: 0, full: false };

/**
 * Records landmarks (never video or images) for the debug panel. Frames go
 * into a ref; React state only carries on/off and a counter refreshed ~4x a second.
 */
export function usePoseRecorder({
  maxMs = DEFAULT_MAX_RECORDING_MS,
  onFull,
}: { maxMs?: number; /** Called once when the cap stops the recording. */ onFull?: () => void } = {}) {
  const onFullRef = useRef(onFull);
  useLayoutEffect(() => {
    onFullRef.current = onFull;
  });
  const recorderRef = useRef<Recorder | null>(null);
  // Built once, on first use (not on every render).
  const getRecorder = useCallback((): Recorder => (recorderRef.current ??= createRecorder({ maxMs })), [maxMs]);
  const recordingRef = useRef(false);
  const aspectRef = useRef<number | undefined>(undefined);
  const lastUiRef = useRef(0);
  const [state, setState] = useState<PoseRecorderState>(IDLE);

  const publish = useCallback((recording: boolean) => {
    const rec = getRecorder();
    setState({ recording, frames: rec.frameCount, seconds: Math.floor(rec.durationMs / 1000), full: rec.full });
  }, [getRecorder]);

  /** Call for every camera frame; ignored unless recording. */
  const tap = useCallback(
    (landmarks: Landmark[] | null, timestampMs: number, world: Landmark[] | null, aspectRatio?: number) => {
      if (!recordingRef.current) return;
      const rec = getRecorder();
      rec.push(landmarks, timestampMs, world);
      if (aspectRatio) aspectRef.current = aspectRatio;
      if (rec.full) {
        recordingRef.current = false;
        publish(false);
        onFullRef.current?.();
        return;
      }
      if (timestampMs - lastUiRef.current >= COUNTER_UPDATE_MS) {
        lastUiRef.current = timestampMs;
        publish(true);
      }
    },
    [publish, getRecorder],
  );

  const start = useCallback(() => {
    getRecorder().reset();
    lastUiRef.current = 0;
    recordingRef.current = true;
    publish(true);
  }, [publish, getRecorder]);

  const stop = useCallback(() => {
    recordingRef.current = false;
    publish(false);
  }, [publish]);

  const toRecording = useCallback(
    (meta: RecordingMeta): Recording => getRecorder().toRecording({ ...meta, aspectRatio: aspectRef.current }),
    [getRecorder],
  );

  // Leaving the screen drops the frames.
  useEffect(() => {
    return () => {
      recordingRef.current = false;
      recorderRef.current?.reset();
    };
  }, []);

  return { state, tap, start, stop, toRecording };
}
