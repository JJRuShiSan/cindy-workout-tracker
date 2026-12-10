"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import type { Landmark } from "@/lib/pose/geometry";
import { LANDMARK as L } from "@/lib/pose/movements";
import { ACCENT, TEXT } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Body lines to draw (arms, torso, legs). Face and hands are skipped. */
const CONNECTIONS: [number, number][] = [
  [L.LEFT_SHOULDER, L.RIGHT_SHOULDER],
  [L.LEFT_SHOULDER, L.LEFT_ELBOW],
  [L.LEFT_ELBOW, L.LEFT_WRIST],
  [L.RIGHT_SHOULDER, L.RIGHT_ELBOW],
  [L.RIGHT_ELBOW, L.RIGHT_WRIST],
  [L.LEFT_SHOULDER, L.LEFT_HIP],
  [L.RIGHT_SHOULDER, L.RIGHT_HIP],
  [L.LEFT_HIP, L.RIGHT_HIP],
  [L.LEFT_HIP, L.LEFT_KNEE],
  [L.LEFT_KNEE, L.LEFT_ANKLE],
  [L.RIGHT_HIP, L.RIGHT_KNEE],
  [L.RIGHT_KNEE, L.RIGHT_ANKLE],
];
const JOINTS = [...new Set(CONNECTIONS.flat())];
const MIN_VISIBILITY = 0.5;

export interface SkeletonOverlayHandle {
  /** Draw one frame. `videoWidth/Height` are the camera's real size (for object-cover cropping). */
  draw(landmarks: Landmark[] | null, video: { width: number; height: number }, good: boolean): void;
  clear(): void;
}

/** Canvas over the video that draws the detected body. Updated imperatively, not via state. */
export const SkeletonOverlay = forwardRef<SkeletonOverlayHandle, { mirrored: boolean }>(
  function SkeletonOverlay({ mirrored }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useImperativeHandle(ref, () => ({
      clear() {
        const canvas = canvasRef.current;
        canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
      },
      draw(landmarks, video, good) {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;

        // Match the canvas to its on-screen size (sharp on high-DPI phones).
        const dpr = window.devicePixelRatio || 1;
        const cw = canvas.clientWidth;
        const ch = canvas.clientHeight;
        if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
          canvas.width = Math.round(cw * dpr);
          canvas.height = Math.round(ch * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);
        if (!landmarks || !video.width || !video.height) return;

        // Same math as CSS object-fit: cover, so points line up with the video.
        const scale = Math.max(cw / video.width, ch / video.height);
        const dw = video.width * scale;
        const dh = video.height * scale;
        const ox = (cw - dw) / 2;
        const oy = (ch - dh) / 2;
        const px = (lm: Landmark) => [ox + lm.x * dw, oy + lm.y * dh] as const;
        const seen = (i: number) => (landmarks[i]?.visibility ?? 0) >= MIN_VISIBILITY;

        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.strokeStyle = good ? ACCENT : TEXT;
        for (const [a, b] of CONNECTIONS) {
          if (!seen(a) || !seen(b)) continue;
          const [ax, ay] = px(landmarks[a]!);
          const [bx, by] = px(landmarks[b]!);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
        ctx.fillStyle = TEXT;
        for (const i of JOINTS) {
          if (!seen(i)) continue;
          const [x, y] = px(landmarks[i]!);
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    }));

    return (
      <canvas
        ref={canvasRef}
        aria-hidden
        className={cn("pointer-events-none absolute inset-0 h-full w-full", mirrored && "-scale-x-100")}
      />
    );
  },
);
