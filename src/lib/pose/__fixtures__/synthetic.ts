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

export interface HangSpec {
  /** Elbow angle of both arms (180 = dead hang, ~45 = chin over the bar). */
  elbow: number;
  visibility?: number;
  /** Hands down by the hips instead of on the bar. */
  standing?: boolean;
}

/**
 * Front-view pull-up frame. Hands are fixed on the bar; the shoulders hang
 * below by the arm "reach" for the given elbow angle; the nose sits 0.12 above
 * the shoulders, so with 0.12-long arm segments the chin clears the bar once
 * the elbow is under ~60°.
 */
export function makeHang({ elbow, visibility = 0.95, standing = false }: HangSpec): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.1 }));
  const at = (x: number, y: number): Landmark => ({ x, y, z: 0, visibility });
  const seg = 0.12;
  const barY = 0.15;

  for (const [s, dir] of [
    [SIDES.left, 1],
    [SIDES.right, -1],
  ] as const) {
    const shoulderX = 0.5 + dir * 0.08;
    if (standing) {
      const shoulderY = 0.35;
      lm[s.shoulder] = at(shoulderX, shoulderY);
      lm[s.elbow] = at(shoulderX, shoulderY + seg);
      lm[s.wrist] = at(shoulderX, shoulderY + 2 * seg);
      lm[s.hip] = at(shoulderX, shoulderY + 0.3);
      lm[0] = at(0.5, shoulderY - 0.12);
      continue;
    }
    // Shoulder–wrist distance for this elbow angle (two equal segments).
    const reach = 2 * seg * Math.sin(rad(elbow) / 2);
    const shoulderY = barY + reach;
    // Elbow sticks out sideways so both segments keep their length.
    const out = seg * Math.cos(rad(elbow) / 2);
    lm[s.wrist] = at(shoulderX, barY);
    lm[s.shoulder] = at(shoulderX, shoulderY);
    lm[s.elbow] = at(shoulderX + dir * out, (barY + shoulderY) / 2);
    lm[s.hip] = at(shoulderX, shoulderY + 0.3);
    lm[0] = at(0.5, shoulderY - 0.12);
  }
  return lm;
}

/** Elbow angles for one pull-up: hang, pull to `top`, lower back to `bottom`. */
export function pullUpElbows(top = 45, bottom = 170, frames = 12): number[] {
  return [...Array(6).fill(bottom), ...ramp(bottom, top, frames), ...Array(4).fill(top), ...ramp(top, bottom, frames), ...Array(6).fill(bottom)];
}

export interface SquatSpec {
  /** 0 = standing tall, 1 = deep squat (hip clearly below the knee). */
  depth: number;
  visibility?: number;
  /** Lying on the floor (body horizontal) instead of standing. */
  lying?: boolean;
}

/**
 * Side-view squat frame. The ankle is fixed; the shin leans forward, the thigh
 * rotates back from vertical (0° standing → 105° at depth 1, hip below the
 * knee past ~90°), and the torso leans forward.
 */
export function makeSquat({ depth, visibility = 0.95, lying = false }: SquatSpec): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.1 }));
  const at = (x: number, y: number): Landmark => ({ x, y, z: 0, visibility });
  const s = SIDES.left;
  const shin = 0.2;
  const thigh = 0.2;
  const torso = 0.25;

  if (lying) {
    lm[s.ankle] = at(0.8, 0.85);
    lm[s.knee] = at(0.6, 0.85);
    lm[s.hip] = at(0.4, 0.85);
    lm[s.shoulder] = at(0.15, 0.83);
    return lm;
  }

  const shinLean = rad(depth * 30);
  const thighAngle = rad(depth * 105);
  const torsoLean = rad(depth * 45);
  const ankle = { x: 0.5, y: 0.85 };
  const knee = { x: ankle.x + shin * Math.sin(shinLean), y: ankle.y - shin * Math.cos(shinLean) };
  const hip = { x: knee.x - thigh * Math.sin(thighAngle), y: knee.y - thigh * Math.cos(thighAngle) };
  const shoulder = { x: hip.x + torso * Math.sin(torsoLean), y: hip.y - torso * Math.cos(torsoLean) };

  lm[s.ankle] = at(ankle.x, ankle.y);
  lm[s.knee] = at(knee.x, knee.y);
  lm[s.hip] = at(hip.x, hip.y);
  lm[s.shoulder] = at(shoulder.x, shoulder.y);
  return lm;
}

/** Depth values for one squat: stand, go down to `bottom`, stand back up. */
export function squatDepths(bottom = 1, frames = 12): number[] {
  return [...Array(6).fill(0), ...ramp(0, bottom, frames), ...Array(4).fill(bottom), ...ramp(bottom, 0, frames), ...Array(6).fill(0)];
}
