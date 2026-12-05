"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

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
 * getUserMedia → <video>. Frames stay on the device: this hook only attaches
 * the stream to the given video element. Only use it on setup / live screens.
 */
export function useCamera(videoRef: RefObject<HTMLVideoElement | null>) {
  const [state, setState] = useState<CameraState>("idle");
  const [facingMode, setFacingMode] = useState<FacingMode>("user");
  const [canSwitch, setCanSwitch] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const requestId = useRef(0);

  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, [videoRef]);

  // The video element can change (e.g. switching tabs remounts the camera card):
  // keep the running stream attached to whichever element is current.
  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!video || !stream || video.srcObject === stream) return;
    video.srcObject = stream;
    void video.play().catch(() => {});
  });

  const stop = useCallback(() => {
    requestId.current++;
    releaseStream();
    setState("idle");
  }, [releaseStream]);

  const start = useCallback(
    async (mode: FacingMode = facingMode) => {
      if (typeof window !== "undefined" && !window.isSecureContext) {
        setState("insecure");
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setState("unavailable");
        return;
      }

      const id = ++requestId.current;
      setState("requesting");
      releaseStream();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        // A newer start()/stop() happened while we waited: drop this stream.
        if (id !== requestId.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        setFacingMode(mode);

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => undefined); // autoplay is allowed: muted + playsInline
        }

        const devices = await navigator.mediaDevices.enumerateDevices();
        setCanSwitch(devices.filter((d) => d.kind === "videoinput").length > 1);
        setState("ready");
      } catch (error) {
        if (id !== requestId.current) return;
        setState(toCameraState(error));
      }
    },
    [facingMode, releaseStream, videoRef],
  );

  const switchCamera = useCallback(
    () => start(facingMode === "user" ? "environment" : "user"),
    [facingMode, start],
  );

  // Always release the camera when the component unmounts.
  useEffect(() => () => releaseStream(), [releaseStream]);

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
