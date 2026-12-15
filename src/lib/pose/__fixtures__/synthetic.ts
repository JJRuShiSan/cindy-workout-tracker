/**
 * Builds synthetic side-view landmark frames for tests: a body in a plank
 * (or standing) with a chosen elbow angle and shoulder–hip–ankle angle.
 * Real recorded fixtures (JSON) go next to this file.
 */
import type { Movement } from "@/lib/cindy";
import type { Landmark } from "../geometry";
import type { Recording } from "../recording";
import { SIDES } from "../movements";

const rad = (deg: number) => (deg * Math.PI) / 180;

export interface PoseSpec {
  elbow: number;
  body?: number;
  /** Visibility of the visible (left) side. */
  visibility?: number;
  standing?: boolean;
  /** Hands held above the shoulders instead of down on the floor. */
  handsUp?: boolean;
  /** Also show the right side (same position) at this visibility, as when both sides are seen. */
  otherSideVisibility?: number;
  /** The right side's elbow angle, when it reads differently from the left (default: the same). */
  otherSideElbow?: number;
}

/**
 * Copies the left side's points of `from` onto the right side of `lm` at
 * `visibility` (both sides seen). `from` defaults to `lm` itself: same pose.
 */
function mirrorSides(lm: Landmark[], visibility: number | undefined, from: readonly Landmark[] = lm): Landmark[] {
  if (visibility === undefined) return lm;
  const keys = ["shoulder", "elbow", "wrist", "hip", "knee", "ankle"] as const;
  for (const k of keys) {
    const p = from[SIDES.left[k]]!;
    lm[SIDES.right[k]] = { ...p, visibility };
  }
  return lm;
}

export function makePose({
  elbow,
  body = 178,
  visibility = 0.95,
  standing = false,
  handsUp = false,
  otherSideVisibility,
  otherSideElbow,
}: PoseSpec): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.1 }));
  const at = (x: number, y: number): Landmark => ({ x, y, z: 0, visibility });
  const s = SIDES.left;

  // Hands planted on the floor at (0.35, 0.69); the shoulder rides above them as the elbows bend
  // (two 0.12-long arm segments), so a lower push-up brings the shoulder towards the hands.
  const seg = 0.12;
  const handsAt = { x: 0.35, y: 0.69 };
  let wrist: { x: number; y: number };
  let shoulder: { x: number; y: number };
  let elbowPt: { x: number; y: number };
  if (standing) {
    // Arms hanging by the sides; the hands swing up as the elbows bend (a curl), the shoulder stays put.
    shoulder = { x: 0.35, y: 0.45 };
    elbowPt = { x: shoulder.x, y: shoulder.y + seg };
    wrist = { x: elbowPt.x + seg * Math.sin(rad(elbow)), y: elbowPt.y - seg * Math.cos(rad(elbow)) };
  } else {
    wrist = handsAt;
    const reach = 2 * seg * Math.sin(rad(elbow) / 2);
    shoulder = { x: handsAt.x, y: handsAt.y - reach };
    elbowPt = { x: handsAt.x + seg * Math.cos(rad(elbow) / 2), y: handsAt.y - reach / 2 };
  }
  if (handsUp) wrist = { x: wrist.x, y: shoulder.y - 0.2 };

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
  const other = otherSideElbow === undefined ? lm : makePose({ elbow: otherSideElbow, body, visibility, standing, handsUp });
  return mirrorSides(lm, otherSideVisibility, other);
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

/** Shoulder-to-hip length in the front-view builders: 1.5 × the 0.12 upper arm, as in an adult. */
const TORSO = 0.18;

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
      lm[s.hip] = at(shoulderX, shoulderY + TORSO);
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
    lm[s.hip] = at(shoulderX, shoulderY + TORSO);
    lm[0] = at(0.5, shoulderY - 0.12);
  }
  return lm;
}

export interface RaisedArmsSpec {
  /** Height of both hands (y, 0 = top of the frame). Straight overhead = 0.11. */
  handY: number;
  visibility?: number;
}

/**
 * Front view of someone standing (no bar) with both hands raised: shoulders
 * fixed at y 0.35, nose at 0.23, hands at `handY` straight above the
 * shoulders. Lower hands bend the elbows outwards (0.12-long segments).
 */
export function makeRaisedArms({ handY, visibility = 0.95 }: RaisedArmsSpec): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.1 }));
  const at = (x: number, y: number): Landmark => ({ x, y, z: 0, visibility });
  const seg = 0.12;
  const shoulderY = 0.35;
  const half = Math.min(seg, (shoulderY - handY) / 2);
  const out = Math.sqrt(seg * seg - half * half);
  for (const [s, dir] of [
    [SIDES.left, 1],
    [SIDES.right, -1],
  ] as const) {
    const shoulderX = 0.5 + dir * 0.08;
    lm[s.shoulder] = at(shoulderX, shoulderY);
    lm[s.wrist] = at(shoulderX, handY);
    lm[s.elbow] = at(shoulderX + dir * out, (shoulderY + handY) / 2);
    lm[s.hip] = at(shoulderX, shoulderY + TORSO);
  }
  lm[0] = at(0.5, 0.23);
  return lm;
}

export interface ArmsSpec {
  /** Height of both hands (y). They sit straight above the shoulders. */
  handY: number;
  /** Elbow angle of both arms (180 = straight). */
  elbow: number;
  /** Shoulder height (y); the nose is 0.12 above, the hips 0.18 below. Default 0.35. */
  shoulderY?: number;
  visibility?: number;
}

/**
 * Front view, standing with no bar, with the arms' 2D shape set directly:
 * hands at `handY`, elbows bent to `elbow`. The arm segments get whatever 2D
 * length that takes, so hands close to the shoulders with straight arms
 * means arms pointed at the camera (short in 2D). Shoulders 0.16 apart.
 */
export function makeArms({ handY, elbow, shoulderY = 0.35, visibility = 0.95 }: ArmsSpec): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.1 }));
  const at = (x: number, y: number): Landmark => ({ x, y, z: 0, visibility });
  const half = (shoulderY - handY) / 2;
  // Elbow off the shoulder–hand line so the angle at the elbow is `elbow`.
  const out = half / Math.tan(rad(Math.max(elbow, 1)) / 2);
  for (const [s, dir] of [
    [SIDES.left, 1],
    [SIDES.right, -1],
  ] as const) {
    const shoulderX = 0.5 + dir * 0.08;
    lm[s.shoulder] = at(shoulderX, shoulderY);
    lm[s.wrist] = at(shoulderX, handY);
    lm[s.elbow] = at(shoulderX + dir * out, shoulderY - half);
    lm[s.hip] = at(shoulderX, shoulderY + TORSO);
  }
  lm[0] = at(0.5, shoulderY - 0.12);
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
  /** Also show the right side (same position) at this visibility, as when both sides are seen. */
  otherSideVisibility?: number;
}

/**
 * Side-view squat frame. The ankle is fixed; the shin leans forward, the thigh
 * rotates back from vertical (0° standing → 105° at depth 1, hip below the
 * knee past ~90°), and the torso leans forward.
 */
export function makeSquat({ depth, visibility = 0.95, lying = false, otherSideVisibility }: SquatSpec): Landmark[] {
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
    return mirrorSides(lm, otherSideVisibility);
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
  return mirrorSides(lm, otherSideVisibility);
}

export interface SquatTiming {
  /** Going down (ms), eased like a real movement (slow–fast–slow). */
  downMs: number;
  /** Time spent at the bottom before rising (ms). 0 = bounce straight back up. */
  bottomMs: number;
  upMs: number;
  /** Time standing tall before the next rep (ms). */
  topMs: number;
}

export interface TimedFrame<T> {
  t: number;
  spec: T;
}

/**
 * `reps` squats in a row at `fps`, as timestamped depths: stand for `leadMs`,
 * then the reps back to back, then stand for `leadMs` again. `offsetMs` shifts
 * where the camera's frames fall within the movement.
 */
export function timedSquats(
  { fps, reps, offsetMs = 0, leadMs = 500 }: { fps: number; reps: number; offsetMs?: number; leadMs?: number },
  { downMs, bottomMs, upMs, topMs }: SquatTiming,
): TimedFrame<SquatSpec>[] {
  const repMs = downMs + bottomMs + upMs + topMs;
  const total = reps * repMs;
  const depthAt = (u: number) => {
    if (u < downMs) return (1 - Math.cos((Math.PI * u) / downMs)) / 2;
    if (u < downMs + bottomMs) return 1;
    if (u < downMs + bottomMs + upMs) return (1 + Math.cos((Math.PI * (u - downMs - bottomMs)) / upMs)) / 2;
    return 0;
  };
  const frames: TimedFrame<SquatSpec>[] = [];
  for (let t = 0; t <= total + 2 * leadMs; t += 1000 / fps) {
    const u = t - leadMs + offsetMs;
    frames.push({ t, spec: { depth: u < 0 || u >= total ? 0 : depthAt(u % repMs) } });
  }
  return frames;
}

/** Depth values for one squat: stand, go down to `bottom`, stand back up. */
export function squatDepths(bottom = 1, frames = 12): number[] {
  return [...Array(6).fill(0), ...ramp(0, bottom, frames), ...Array(4).fill(bottom), ...ramp(bottom, 0, frames), ...Array(6).fill(0)];
}

/** Wraps frames (null = nobody in view) into a Recording at a fixed `fps`, as the recorder would write it. */
export function makeRecording(
  movement: Movement,
  frames: readonly (Landmark[] | null)[],
  meta: { expectedReps: number; expectedNoReps?: number; fps?: number; strict?: boolean; aspectRatio?: number },
): Recording {
  const fps = meta.fps ?? 30;
  return {
    movement,
    expectedReps: meta.expectedReps,
    expectedNoReps: meta.expectedNoReps ?? 0,
    fps,
    ...(meta.strict ? { strict: true } : {}),
    ...(meta.aspectRatio ? { aspectRatio: meta.aspectRatio } : {}),
    frames: frames.map((landmarks, i) => ({
      t: Math.round((i * 1000) / fps),
      landmarks: landmarks ? landmarks.map((l) => ({ x: l.x, y: l.y, z: l.z, visibility: l.visibility ?? 0 })) : [],
    })),
  };
}
