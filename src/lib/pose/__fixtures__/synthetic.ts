/**
 * Builds synthetic side-view landmark frames for tests: a body in a plank
 * (or standing) with a chosen elbow angle and shoulder–hip–ankle angle.
 * Real recorded fixtures (JSON) go next to this file.
 */
import type { Landmark } from "../geometry";
import { SIDES } from "../movements";

const rad = (deg: number) => (deg * Math.PI) / 180;

export interface PoseSpec {
  elbow: number;
  body?: number;
  /** Visibility of the visible (left) side. */
  visibility?: number;
  standing?: boolean;
}

export function makePose({ elbow, body = 178, visibility = 0.95, standing = false }: PoseSpec): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.1 }));
  const at = (x: number, y: number): Landmark => ({ x, y, z: 0, visibility });
  const s = SIDES.left;

  const shoulder = { x: 0.35, y: 0.45 };
  // Upper arm hangs straight down; the forearm opens by `elbow` degrees from the upper arm.
  const elbowPt = { x: shoulder.x, y: shoulder.y + 0.12 };
  const wrist = { x: elbowPt.x + 0.12 * Math.sin(rad(elbow)), y: elbowPt.y - 0.12 * Math.cos(rad(elbow)) };

  let hip: { x: number; y: number };
  let ankle: { x: number; y: number };
  if (standing) {
    hip = { x: shoulder.x, y: shoulder.y + 0.25 };
    ankle = { x: shoulder.x, y: shoulder.y + 0.5 };
  } else {
    // Torso horizontal; legs bend at the hip by (180 − body) degrees (sagging downward).
    hip = { x: shoulder.x + 0.22, y: shoulder.y };
    ankle = { x: hip.x - 0.26 * Math.cos(rad(body)), y: hip.y + 0.26 * Math.sin(rad(body)) };
  }

  lm[s.shoulder] = at(shoulder.x, shoulder.y);
  lm[s.elbow] = at(elbowPt.x, elbowPt.y);
  lm[s.wrist] = at(wrist.x, wrist.y);
  lm[s.hip] = at(hip.x, hip.y);
  lm[s.knee] = at((hip.x + ankle.x) / 2, (hip.y + ankle.y) / 2);
  lm[s.ankle] = at(ankle.x, ankle.y);
  return lm;
}

/** Linear ramp from `from` to `to` over `frames` frames (inclusive of `to`). */
export function ramp(from: number, to: number, frames: number): number[] {
  return Array.from({ length: frames }, (_, i) => from + ((to - from) * (i + 1)) / frames);
}

/** Elbow angles for one push-up: hold the top, go down to `bottom`, come back up. */
export function pushUpElbows(bottom = 75, top = 172, frames = 12): number[] {
  return [...Array(6).fill(top), ...ramp(top, bottom, frames), ...Array(4).fill(bottom), ...ramp(bottom, top, frames), ...Array(6).fill(top)];
}
