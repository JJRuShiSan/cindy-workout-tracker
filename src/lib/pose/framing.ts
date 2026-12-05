/**
 * "Is the whole body (and the bar) in frame?", for the start screen's camera
 * check. Pure: landmarks in, checks out. Thresholds live in movements.ts.
 *
 * The bar itself can't be seen by pose detection, so "bar in view" means the
 * hands were seen above the head (hanging from or reaching up to the bar).
 */
import type { Landmark } from "./geometry";
import { FRAMING, SIDES, LANDMARK, type BodySide } from "./movements";

export type FramingStatus =
  | { ok: true }
  | { ok: false; reason: "no_person" | "partial_body" | "bar_not_visible" | "too_close" };

export interface FramingChecks {
  /** Someone is in view at all. */
  person: boolean;
  /** Head to feet on one side, inside the frame. */
  wholeBody: boolean;
  /** The body fills too much of the frame height. */
  tooClose: boolean;
  /** Hands seen above the head in this frame. */
  handsUp: boolean;
}

const NONE: FramingChecks = { person: false, wholeBody: false, tooClose: false, handsUp: false };

function inView(lm: Landmark | undefined): lm is Landmark {
  if (!lm || (lm.visibility ?? 0) < FRAMING.minVisibility) return false;
  const m = FRAMING.edgeMargin;
  return lm.x >= m && lm.x <= 1 - m && lm.y >= m && lm.y <= 1 - m;
}

function sideInView(landmarks: readonly Landmark[], side: BodySide): boolean {
  return [side.shoulder, side.hip, side.knee, side.ankle].every((i) => inView(landmarks[i]));
}

/** The individual checks for one frame. */
export function framingChecks(landmarks: readonly Landmark[] | null): FramingChecks {
  if (!landmarks?.length) return NONE;
  const nose = landmarks[LANDMARK.NOSE];
  const shoulders = [SIDES.left.shoulder, SIDES.right.shoulder].map((i) => landmarks[i]);
  const person = inView(nose) || shoulders.some(inView);
  if (!person) return NONE;

  const sides = [SIDES.left, SIDES.right].filter((side) => sideInView(landmarks, side));
  const wholeBody = inView(nose) && sides.length > 0;

  // Too close: head-to-feet height (any visible ankle) fills almost the whole frame,
  // or the body runs off the top and bottom edges at once.
  const ankles = [SIDES.left.ankle, SIDES.right.ankle].map((i) => landmarks[i]).filter(inView);
  const top = nose && (nose.visibility ?? 0) >= FRAMING.minVisibility ? nose.y : null;
  const bottom = ankles.length ? Math.max(...ankles.map((a) => a.y)) : null;
  const tooClose =
    (top !== null && bottom !== null && bottom - top > FRAMING.maxBodyHeight) ||
    (!wholeBody && (nose?.y ?? 1) < FRAMING.edgeMargin && shoulders.some((s) => s && s.y > 1 - FRAMING.edgeMargin));

  // Hands up: both wrists seen above the nose by a margin scaled to the torso.
  const torso = sides[0] ? Math.abs(landmarks[sides[0].hip]!.y - landmarks[sides[0].shoulder]!.y) : 0;
  const wrists = [SIDES.left.wrist, SIDES.right.wrist].map((i) => landmarks[i]);
  const handsUp =
    inView(nose) && torso > 0 && wrists.every((w) => inView(w) && nose!.y - w.y > FRAMING.handsAboveNose * torso);

  return { person, wholeBody: wholeBody && !tooClose, tooClose, handsUp };
}

/**
 * One status for the frame. `barSeen` is whether the hands have been seen
 * up at the bar at any point (the caller remembers it between frames).
 */
export function checkFraming(
  landmarks: readonly Landmark[] | null,
  options: { requireBar: boolean; barSeen?: boolean },
): FramingStatus {
  const checks = framingChecks(landmarks);
  if (!checks.person) return { ok: false, reason: "no_person" };
  if (checks.tooClose) return { ok: false, reason: "too_close" };
  if (!checks.wholeBody) return { ok: false, reason: "partial_body" };
  if (options.requireBar && !(options.barSeen || checks.handsUp)) return { ok: false, reason: "bar_not_visible" };
  return { ok: true };
}
