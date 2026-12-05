"use client";

import { useCallback, useEffect, useSyncExternalStore, type RefObject } from "react";

export type CameraState =
  | "idle"
  | "requesting"
  | "ready"
  | "denied" // user or browser blocked permission
  | "insecure" // page isn't HTTPS / localhost, so the browser hides the camera
  | "unavailable" // no camera found
  | "in_use" // another app is holding the camera
  | "error";

export type FacingMode = "user" | "environment";

/**
 * One camera for the whole app, shared by the screens that use it (start and
 * live). Moving from Start to Live keeps the stream running: when the last
 * screen using it unmounts, the camera is released only after a short
 * handoff, which the next screen cancels by mounting. Leaving for any other
 * page turns it off.
 */
interface CameraSession {
  state: CameraState;
  facingMode: FacingMode;
  canSwitch: boolean;
}

/**
 * Long enough for a client-side navigation to mount the next screen. Today
 * Start unmounts and Live mounts in the same commit; if a loading boundary is
 * ever added on the way to /live, check the camera still survives the wait.
 */
const HANDOFF_MS = 2000;

let session: CameraSession = { state: "idle", facingMode: "user", canSwitch: false };
let stream: MediaStream | null = null;
let requestId = 0;
let users = 0;
let releaseTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function update(patch: Partial<CameraSession>) {
  session = { ...session, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
const getSnapshot = () => session;
const SERVER_SNAPSHOT: CameraSession = { state: "idle", facingMode: "user", canSwitch: false };
const getServerSnapshot = () => SERVER_SNAPSHOT;

function releaseStream() {
  stream?.getTracks().forEach((track) => track.stop());
  stream = null;
}

function stopCamera() {
  requestId++;
  releaseStream();
  update({ state: "idle" });
}

/**
 * getUserMedia → <video>. Frames stay on the device: this hook only attaches
 * the stream to the given video element. Only use it on the start and live
 * screens.
 */
export function useCamera(videoRef: RefObject<HTMLVideoElement | null>) {
  const { state, facingMode, canSwitch } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // Count the screens using the camera; release it shortly after the last one leaves.
  useEffect(() => {
    users++;
    if (releaseTimer) clearTimeout(releaseTimer);
    releaseTimer = null;
    return () => {
      users--;
      if (users > 0) return;
      releaseTimer = setTimeout(() => {
        releaseTimer = null;
        if (users === 0) stopCamera();
      }, HANDOFF_MS);
    };
  }, []);

  // The video element can change (switching tabs remounts the camera card, or
  // the next screen has its own): keep the running stream attached to it.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream || video.srcObject === stream) return;
    video.srcObject = stream;
    void video.play().catch(() => {});
  });

  const stop = useCallback(() => stopCamera(), []);

  const start = useCallback(
    async (mode: FacingMode = session.facingMode) => {
      if (typeof window !== "undefined" && !window.isSecureContext) {
        update({ state: "insecure" });
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        update({ state: "unavailable" });
        return;
      }

      const id = ++requestId;
      update({ state: "requesting" });
      releaseStream();

      try {
        const next = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        // A newer start()/stop() happened while we waited: drop this stream.
        if (id !== requestId) {
          next.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = next;
        // The camera can be taken away (another app, permission revoked, the
        // phone locking): show it as off, so the screen offers to turn it on again.
        next.getVideoTracks()[0]?.addEventListener("ended", () => {
          if (stream === next) stopCamera();
        });

        const video = videoRef.current;
        if (video) {
          video.srcObject = next;
          await video.play().catch(() => undefined); // autoplay is allowed: muted + playsInline
        }

        const devices = await navigator.mediaDevices.enumerateDevices();
        if (id !== requestId) return;
        update({
          state: "ready",
          facingMode: mode,
          canSwitch: devices.filter((d) => d.kind === "videoinput").length > 1,
        });
      } catch (error) {
        if (id !== requestId) return;
        update({ state: toCameraState(error) });
      }
    },
    [videoRef],
  );

  const switchCamera = useCallback(
    () => start(session.facingMode === "user" ? "environment" : "user"),
    [start],
  );

  return { state, facingMode, canSwitch, start, stop, switchCamera };
}

function toCameraState(error: unknown): CameraState {
  const name = error instanceof DOMException ? error.name : "";
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
    case "OverconstrainedError":
      return "unavailable";
    case "NotReadableError":
    case "AbortError":
      return "in_use";
    default:
      return "error";
  }
}
