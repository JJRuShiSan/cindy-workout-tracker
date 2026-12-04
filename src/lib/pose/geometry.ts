/** Pure geometry helpers over pose landmarks. No React, no I/O. */

/** A MediaPipe landmark: x, y normalized to the video frame (0–1), visibility 0–1. */
export interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

/**
 * Angle ABC in degrees (vertex at b), 0–180.
 *
 * MediaPipe x is a fraction of the frame WIDTH and y of the HEIGHT, so on a
 * 16:9 camera one x unit is longer than one y unit. Pass the frame's
 * width / height so angles are measured in real (pixel) space.
 */
export function angleDeg(a: Landmark, b: Landmark, c: Landmark, aspectRatio = 1): number {
  const abx = (a.x - b.x) * aspectRatio;
  const aby = a.y - b.y;
  const cbx = (c.x - b.x) * aspectRatio;
  const cby = c.y - b.y;
  const lengths = Math.hypot(abx, aby) * Math.hypot(cbx, cby);
  if (lengths === 0) return 0;
  const cos = (abx * cbx + aby * cby) / lengths;
  return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
}

/**
 * Angle (0–90°) between the line a→b and the horizontal.
 * 0 = perfectly horizontal (plank), 90 = vertical (standing).
 */
export function tiltFromHorizontalDeg(a: Landmark, b: Landmark, aspectRatio = 1): number {
  const dx = Math.abs((b.x - a.x) * aspectRatio);
  const dy = Math.abs(b.y - a.y);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/** Lowest visibility among the given landmarks (0 if any is missing). */
export function minVisibility(landmarks: readonly Landmark[], indices: readonly number[]): number {
  let min = 1;
  for (const i of indices) {
    const v = landmarks[i]?.visibility ?? 0;
    if (v < min) min = v;
  }
  return min;
}

/** Whether every landmark in `indices` has visibility ≥ threshold. */
export function areVisible(
  landmarks: readonly Landmark[],
  indices: readonly number[],
  threshold: number,
): boolean {
  return minVisibility(landmarks, indices) >= threshold;
}

/**
 * Exponential moving average for a stream of numbers. Lower `alpha` = smoother
 * but slower to react. Returns the smoothed value for each new sample.
 */
export function createEma(alpha: number): { next: (value: number) => number; reset: () => void } {
  let current: number | null = null;
  return {
    next(value) {
      current = current === null ? value : current + alpha * (value - current);
      return current;
    },
    reset() {
      current = null;
    },
  };
}
