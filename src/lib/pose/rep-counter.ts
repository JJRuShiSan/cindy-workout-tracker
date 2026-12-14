/**
 * Rep counting: an up ⇄ down state machine per movement.
 * Landmarks in, rep events out. Pure: no React, no I/O, no timers;
 * the caller passes each frame's timestamp and the video's aspect ratio.
 *
 * Push-up (front, side or angled; arms only, no legs or hips needed):
 *   searching ──(hands down, arm locked out)──▶ up
 *   up ──(elbow ≤ 90° or shoulders down to the hands)──▶ down
 *   down ──(arm locked out again, hands stayed planted)──▶ up
 *                                         ⇒ RepDetected (or NoRep if a trusted body line sagged)
 *   up ──(partway down, back up)──▶ up ⇒ NoRep "go_lower"
 *
 * Pull-up (front or side view, bar = the hands):
 *   searching ──(hands on bar, arms straight)──▶ down
 *   down ──(pulled: shoulders rose, nose above the hands)──▶ up ⇒ RepDetected
 *   up ──(arms straight again)──▶ down
 *   down ──(pulled partway, dropped back)──▶ down ⇒ NoRep "chin_over_bar"
 *   up ──(dropped partway, chin over again)──▶ up ⇒ NoRep "full_hang"
 *
 * Air squat (side view):
 *   searching ──(upright, hips and knees extended)──▶ up
 *   up ──(hip below the knee)──▶ down
 *   down ──(hips and knees extended)──▶ up      ⇒ RepDetected
 *   up ──(partway down, back up)──▶ up          ⇒ NoRep "go_lower"
 *   down ──(partway up, back below)──▶ down     ⇒ NoRep "stand_tall"
 *
 * Hysteresis between the thresholds plus a time-based hold stops jitter from
 * double counting. All timing is in milliseconds from the frame timestamps,
 * so it works the same at 30 fps and 12 fps. Losing the body mid-rep for
 * longer than lostMs drops the attempt with a NoRep "lost_you".
 */
import type { Movement } from "@/lib/cindy";
import {
  angleDeg,
  createEma,
  minVisibility,
  tiltFromHorizontalDeg,
  type Landmark,
} from "./geometry";
import {
  HEAD_POINTS,
  LANDMARK,
  PULL_UP,
  PUSH_UP,
  SIDES,
  SQUAT,
  type BodySide,
  type PullUpConfig,
  type PushUpConfig,
  type SquatConfig,
} from "./movements";

export type NoRepReason =
  | "go_lower"
  | "keep_body_straight"
  | "chin_over_bar"
  | "full_hang"
  | "stand_tall"
  /** The body went out of view mid-rep for too long: the attempt was dropped. */
  | "lost_you";

export type RepCounterEvent =
  | { type: "RepDetected"; movement: Movement; performedAt: number; confidence: number }
  | { type: "NoRep"; movement: Movement; reason: NoRepReason; at: number };

export type RepPhase = "searching" | "up" | "down";

/** What to tell the athlete right now. */
export type RepHint =
  | "manual" // this movement has no detection yet
  | "cant_see_you"
  // push-ups
  | "get_in_position"
  | "straighten_arms"
  | "go_down"
  | "push_up"
  // pull-ups
  | "get_on_bar"
  | "hang_straight"
  | "pull_up"
  | "lower_down"
  // squats
  | "stand_side_on"
  | "stand_tall_to_start"
  | "squat_down"
  | "stand_up";

export interface RepCounterSnapshot {
  movement: Movement;
  phase: RepPhase;
  hint: RepHint;
  visible: boolean;
  /** Smoothed elbow angle in degrees, null when the body isn't visible. */
  elbowAngle: number | null;
  /** Short live readout of the measured values, for tuning (e.g. "Elbow 162° · Body 175°"). */
  readout: string;
  /**
   * The first check that is holding the counter back right now, in plain words
   * (e.g. "hip hasn't dropped far enough"). Empty when nothing blocks. Reporting only.
   */
  why: string;
}

export interface RepCounter {
  /** Feed one frame (null = no person found). Returns the events it produced. */
  push(landmarks: readonly Landmark[] | null, timestampMs: number, aspectRatio: number): RepCounterEvent[];
  /** Current state, for the UI and debugging. */
  snapshot(): RepCounterSnapshot;
  reset(): void;
}

export function createRepCounter(movement: Movement): RepCounter {
  switch (movement) {
    case "push_up":
      return createPushUpCounter();
    case "pull_up":
      return createPullUpCounter();
    case "squat":
      return createSquatCounter();
    default:
      return createManualCounter(movement);
  }
}

// ---------------------------------------------------------------------------
// Shared helpers

/**
 * Time-based holds: a condition only "holds" once it has stayed true for
 * holdMs without a break. Call at() once per frame before held().
 * With holdMs > 0 a single frame (0 ms held) can never pass.
 */
function createHolds<K extends string>(keys: readonly K[], holdMs: number) {
  const since = Object.fromEntries(keys.map((k) => [k, null])) as Record<K, number | null>;
  let now = 0;
  return {
    at(timestampMs: number) {
      now = timestampMs;
    },
    held(key: K, condition: boolean): boolean {
      if (!condition) {
        since[key] = null;
        return false;
      }
      const start = (since[key] ??= now);
      return now - start >= holdMs;
    },
    reset() {
      for (const k of keys) since[k] = null;
    },
  };
}

/** Tracks short dropouts (bridged) vs. losing the body (attempt dropped), by time. */
function createLostTracker(lostMs: number) {
  let lastSeenMs: number | null = null;
  let gone = true; // start as "can't see you"
  return {
    seen(timestampMs: number) {
      lastSeenMs = timestampMs;
      gone = false;
    },
    /** Returns true once the body has been missing long enough to give up. */
    missed(timestampMs: number): boolean {
      gone = lastSeenMs === null || timestampMs - lastSeenMs > lostMs;
      return gone;
    },
    /**
     * A visible frame after a gap longer than lostMs (e.g. the tab was in the
     * background, so no frames arrived at all): the body counts as lost.
     */
    gapTooLong: (timestampMs: number) => lastSeenMs !== null && timestampMs - lastSeenMs > lostMs,
    /** Still within a short dropout (or currently visible). */
    recent: () => !gone,
    reset() {
      lastSeenMs = null;
      gone = true;
    },
  };
}

type SideName = "left" | "right";

interface SideSwitchConfig {
  minVisibility: number;
  sideSwitchMargin: number;
  sideSwitchMs: number;
}

/**
 * Which body side to read, with hysteresis: keep the current side until the
 * other is clearly more visible for a while, or the current one drops out of
 * view while the other is usable. Switching never restarts the rep.
 */
function createSideTracker(config: SideSwitchConfig, ids: (s: BodySide) => readonly number[]) {
  let current: SideName | null = null;
  let otherBetterSince: number | null = null;
  return {
    pick(lm: readonly Landmark[], timestampMs: number) {
      const vis: Record<SideName, number> = {
        left: minVisibility(lm, ids(SIDES.left)),
        right: minVisibility(lm, ids(SIDES.right)),
      };
      const previous = current;
      let side: SideName;
      if (current === null) {
        side = vis.left >= vis.right ? "left" : "right";
      } else {
        side = current;
        const other: SideName = current === "left" ? "right" : "left";
        if (vis[other] >= vis[current] + config.sideSwitchMargin) otherBetterSince ??= timestampMs;
        else otherBetterSince = null;
        const currentGone = vis[current] < config.minVisibility && vis[other] >= config.minVisibility;
        const otherClearlyBetter =
          otherBetterSince !== null && timestampMs - otherBetterSince >= config.sideSwitchMs;
        if (currentGone || otherClearlyBetter) side = other;
      }
      if (side !== previous) otherBetterSince = null;
      current = side;
      return { name: side, points: SIDES[side], vis: vis[side] };
    },
    reset() {
      current = null;
      otherBetterSince = null;
    },
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const fmt = (n: number | null, unit = "") => (n === null ? "–" : `${Math.round(n)}${unit}`);

/** Placeholder for movements without detection: never emits events. */
function createManualCounter(movement: Movement): RepCounter {
  const snap: RepCounterSnapshot = {
    movement,
    phase: "searching",
    hint: "manual",
    visible: false,
    elbowAngle: null,
    readout: "",
    why: "",
  };
  return { push: () => [], snapshot: () => ({ ...snap }), reset: () => undefined };
}

// ---------------------------------------------------------------------------
// Push-ups
//
// Needs only the arm (shoulder, elbow, wrist) on the tracked side. A person
// who is close to the phone, or wearing loose shorts, has no usable hips or
// ankles, so they are never required: a plank is recognised from the arms
// alone (hands down below the shoulders, staying planted while the shoulders
// move toward them). The body line is judged only when it can be trusted.

interface PushUpAttempt {
  /** The elbow went below descentElbowMax. */
  started: boolean;
  /** The body line sagged (below bodyLineMin, trusted, held). */
  sagged: boolean;
  minVisibility: number;
  /** Furthest the shoulder got from its lockout position, in arm lengths. */
  shoulderTravel: number;
  /** How far the wrist had moved from its lockout position at that moment, in arm lengths. */
  wristTravel: number;
  /** Deepest the shoulder got towards the hands, as a fraction of its lockout height above them (0 = none). */
  heightDrop: number;
  /** How far the wrist had moved from its lockout position at that moment, in arm lengths. */
  wristTravelAtDrop: number;
}

const freshPushUpAttempt = (): PushUpAttempt => ({
  started: false,
  sagged: false,
  minVisibility: 1,
  shoulderTravel: 0,
  wristTravel: 0,
  heightDrop: 0,
  wristTravelAtDrop: 0,
});

/** Where the shoulder and wrist were (aspect-corrected) when the arms were last locked out, and the arm length then. */
interface LockoutReference {
  shoulder: { x: number; y: number };
  wrist: { x: number; y: number };
  armLength: number;
}

export function createPushUpCounter(config: PushUpConfig = PUSH_UP): RepCounter {
  const elbowEma = createEma(config.smoothingMs);
  const bodyEma = createEma(config.smoothingMs);
  const shoulderXEma = createEma(config.smoothingMs);
  const shoulderYEma = createEma(config.smoothingMs);
  const wristXEma = createEma(config.smoothingMs);
  const wristYEma = createEma(config.smoothingMs);
  const armEma = createEma(config.smoothingMs);
  const emas = [elbowEma, bodyEma, shoulderXEma, shoulderYEma, wristXEma, wristYEma, armEma];
  const holds = createHolds(["top", "bottom"] as const, config.holdMs);
  // Slower holds, so a flicker in the hands-down or body-line reading can't reset or fail a rep.
  const plankHolds = createHolds(["notPlank"] as const, config.notPlankMs);
  const sagHolds = createHolds(["sag"] as const, config.bodyLineHoldMs);
  const lost = createLostTracker(config.lostMs);
  const sides = createSideTracker(config, (s) => [s.shoulder, s.elbow, s.wrist]);

  let phase: RepPhase = "searching";
  let elbow: number | null = null;
  /** Shoulder–hip–ankle angle when the body line can be trusted, else null. */
  let body: number | null = null;
  let inPlank = false;
  let lockedOutNow = false;
  let visible = false;
  let attempt = freshPushUpAttempt();
  let reference: LockoutReference | null = null;
  /** The side the smoothing last read. */
  let smoothedSide: SideName | null = null;

  const toSearching = () => {
    phase = "searching";
    attempt = freshPushUpAttempt();
    reference = null;
    holds.reset();
    plankHolds.reset();
    sagHolds.reset();
  };

  const resetReadings = () => {
    for (const ema of emas) ema.reset();
    elbow = null;
    body = null;
    inPlank = false;
  };

  const reset = () => {
    toSearching();
    resetReadings();
    lost.reset();
    sides.reset();
    smoothedSide = null;
    visible = false;
  };

  /** A rep is under way: losing the body now throws it away. */
  const inProgress = () => phase === "down" || (phase === "up" && attempt.started);

  /** The body was gone too long: drop any rep under way (and say so). */
  const loseBody = (events: RepCounterEvent[], timestampMs: number) => {
    if (inProgress()) events.push({ type: "NoRep", movement: "push_up", reason: "lost_you", at: timestampMs });
    toSearching();
    resetReadings();
  };

  /** Hands stayed put while the shoulder moved toward them: a push-up, not an arm curl or a wave. */
  const handsPlanted = () =>
    attempt.shoulderTravel >= config.shoulderTravelMin &&
    attempt.wristTravel <= config.handsPlantedMax * attempt.shoulderTravel;

  /** A real but too shallow push-up (for "go lower"): the shoulders did sink, with the hands staying put. */
  const shallowPushUp = () =>
    attempt.heightDrop >= config.goLowerDropMin &&
    attempt.wristTravelAtDrop <= config.handsPlantedMax * Math.max(attempt.shoulderTravel, config.shoulderTravelMin);

  /**
   * The body line (shoulder–hip–ankle) is only judged when all three are
   * clearly seen and agree with a side-on plank: the line from shoulder to
   * ankle is flat, the ankle is further out than the hip, and the hip sits
   * along the way. Otherwise (feet out of frame, loose clothing read as legs,
   * front view) it is skipped, never failed.
   */
  const bodyLineAngle = (lm: readonly Landmark[], p: BodySide, aspectRatio: number): number | null => {
    if (minVisibility(lm, [p.shoulder, p.hip, p.ankle]) < config.minVisibility) return null;
    const sh = lm[p.shoulder]!;
    const hp = lm[p.hip]!;
    const an = lm[p.ankle]!;
    if (tiltFromHorizontalDeg(sh, an, aspectRatio) > config.plankTiltMax) return null;
    const dist = (a: Landmark, b: Landmark) => Math.hypot((a.x - b.x) * aspectRatio, a.y - b.y);
    const shoulderToHip = dist(sh, hp);
    const shoulderToAnkle = dist(sh, an);
    if (shoulderToAnkle < config.bodyLineReachMin * shoulderToHip) return null;
    return angleDeg(sh, hp, an, aspectRatio);
  };

  const push: RepCounter["push"] = (landmarks, timestampMs, aspectRatio) => {
    const events: RepCounterEvent[] = [];
    holds.at(timestampMs);
    plankHolds.at(timestampMs);
    sagHolds.at(timestampMs);

    // 1. Read the frame.
    const best = landmarks ? sides.pick(landmarks, timestampMs) : null;
    visible = best !== null && best.vis >= config.minVisibility;

    if (!landmarks || !best || !visible) {
      if (lost.missed(timestampMs)) loseBody(events, timestampMs);
      return events; // briefly hold state through short dropouts
    }
    if (lost.gapTooLong(timestampMs)) loseBody(events, timestampMs);
    lost.seen(timestampMs);

    const lm = landmarks;
    const p = best.points;
    if (best.name !== smoothedSide) {
      // Now reading the other arm: don't blend the two in the smoothing, and
      // move the lockout reference by how far apart the two arms' points are.
      for (const ema of emas) ema.reset();
      if (reference && smoothedSide !== null) {
        const old = SIDES[smoothedSide];
        const shift = (from: number, to: number) => ({
          x: (lm[to]!.x - lm[from]!.x) * aspectRatio,
          y: lm[to]!.y - lm[from]!.y,
        });
        const dShoulder = shift(old.shoulder, p.shoulder);
        const dWrist = shift(old.wrist, p.wrist);
        reference = {
          ...reference,
          shoulder: { x: reference.shoulder.x + dShoulder.x, y: reference.shoulder.y + dShoulder.y },
          wrist: { x: reference.wrist.x + dWrist.x, y: reference.wrist.y + dWrist.y },
        };
      }
      smoothedSide = best.name;
    }

    const sh = lm[p.shoulder]!;
    const el = lm[p.elbow]!;
    const wr = lm[p.wrist]!;
    const dist2d = (a: Landmark, b: Landmark) => Math.hypot((a.x - b.x) * aspectRatio, a.y - b.y);
    elbow = elbowEma.next(angleDeg(sh, el, wr, aspectRatio), timestampMs);
    const arm = armEma.next(dist2d(sh, el) + dist2d(el, wr), timestampMs) || 1;
    const shoulder = {
      x: shoulderXEma.next(sh.x * aspectRatio, timestampMs),
      y: shoulderYEma.next(sh.y, timestampMs),
    };
    const wrist = { x: wristXEma.next(wr.x * aspectRatio, timestampMs), y: wristYEma.next(wr.y, timestampMs) };
    const bodyRaw = bodyLineAngle(lm, p, aspectRatio);
    body = bodyRaw === null ? null : bodyEma.next(bodyRaw, timestampMs);
    if (bodyRaw === null) bodyEma.reset();

    // Hands down below the shoulders (y grows downward).
    inPlank = (wrist.y - shoulder.y) / arm >= -config.wristAboveShoulderMax;

    // 2. Hands up or off the floor for a good while (standing up, a wave) cancels any attempt.
    if (phase !== "searching" && plankHolds.held("notPlank", !inPlank)) {
      toSearching();
      return events;
    }

    const lockedOut = elbow >= config.topElbowMin;
    lockedOutNow = lockedOut;

    // Remember where the shoulder and hands were at the top, before the descent:
    // the highest the shoulders got, so the first part of the way down doesn't lower it.
    if (lockedOut && (phase === "searching" || (phase === "up" && !attempt.started))) {
      if (!reference || wrist.y - shoulder.y >= reference.wrist.y - reference.shoulder.y) {
        reference = { shoulder, wrist, armLength: arm };
      }
    }
    // Shoulder height above the hands now, against the lockout (see bottomHeightMax).
    const lockoutHeight = reference ? reference.wrist.y - reference.shoulder.y : 0;
    const atBottomHeight =
      reference !== null &&
      lockoutHeight >= config.lockoutHeightMin * reference.armLength &&
      (wrist.y - shoulder.y) / lockoutHeight <= config.bottomHeightMax;
    const track = () => {
      attempt.minVisibility = Math.min(attempt.minVisibility, best.vis);
      if (sagHolds.held("sag", body !== null && body < config.bodyLineMin)) attempt.sagged = true;
      if (reference) {
        if (lockoutHeight >= config.lockoutHeightMin * reference.armLength) {
          const drop = 1 - (wrist.y - shoulder.y) / lockoutHeight;
          if (drop > attempt.heightDrop) {
            attempt.heightDrop = drop;
            attempt.wristTravelAtDrop =
              Math.hypot(wrist.x - reference.wrist.x, wrist.y - reference.wrist.y) / reference.armLength;
          }
        }
        const shoulderTravel = Math.hypot(shoulder.x - reference.shoulder.x, shoulder.y - reference.shoulder.y) / reference.armLength;
        if (shoulderTravel > attempt.shoulderTravel) {
          attempt.shoulderTravel = shoulderTravel;
          attempt.wristTravel = Math.hypot(wrist.x - reference.wrist.x, wrist.y - reference.wrist.y) / reference.armLength;
        }
      }
    };

    // 3. State machine.
    switch (phase) {
      case "searching":
        if (holds.held("top", inPlank && lockedOut)) {
          phase = "up";
          attempt = freshPushUpAttempt();
          holds.reset();
        }
        break;

      case "up":
        if (elbow < config.descentElbowMax) attempt.started = true;
        if (attempt.started) track();

        if (holds.held("bottom", elbow <= config.bottomElbowMax || (attempt.started && atBottomHeight))) {
          phase = "down";
          holds.reset();
        } else if (attempt.started && holds.held("top", lockedOut)) {
          // Came back up without reaching the bottom (a no-rep only if the hands stayed planted).
          if (shallowPushUp()) {
            events.push({ type: "NoRep", movement: "push_up", reason: "go_lower", at: timestampMs });
          }
          attempt = freshPushUpAttempt();
          reference = null;
          holds.reset();
        }
        break;

      case "down":
        track();
        if (holds.held("top", lockedOut)) {
          if (handsPlanted()) {
            events.push(
              attempt.sagged
                ? { type: "NoRep", movement: "push_up", reason: "keep_body_straight", at: timestampMs }
                : {
                    type: "RepDetected",
                    movement: "push_up",
                    performedAt: timestampMs,
                    confidence: round2(attempt.minVisibility),
                  },
            );
          }
          phase = "up";
          attempt = freshPushUpAttempt();
          reference = null;
          holds.reset();
        }
        break;
    }

    return events;
  };

  const snapshot = (): RepCounterSnapshot => ({
    movement: "push_up",
    phase,
    hint:
      phase === "down"
        ? "push_up"
        : phase === "up"
          ? "go_down"
          : !(visible || lost.recent())
            ? "cant_see_you"
            : !inPlank
              ? "get_in_position"
              : "straighten_arms",
    visible,
    elbowAngle: elbow === null ? null : Math.round(elbow),
    readout: `Elbow ${fmt(elbow, "°")} · Body ${body === null ? "not used" : fmt(body, "°")}`,
    why: !visible
      ? "can't see shoulder, elbow and wrist"
      : phase === "searching"
        ? !inPlank
          ? "hands aren't down below your shoulders"
          : !lockedOutNow
            ? "arms aren't locked out"
            : ""
        : phase === "up"
          ? elbow !== null && elbow > config.bottomElbowMax
            ? "elbow hasn't bent far enough"
            : ""
          : !lockedOutNow
            ? "arms haven't locked out yet"
            : "",
  });

  return { push, snapshot, reset };
}

// ---------------------------------------------------------------------------
// Pull-ups

interface PullUpAttempt {
  /** Pull started (elbow bent below pullStartElbowMax) since the last full hang. */
  pulled: boolean;
  /** Nose dropped clearly below the bar while in the "up" phase. */
  droppedBelowBar: boolean;
  /** A fully straight-arm hang (elbow ≥ hangElbowMin) was seen since the last rep. */
  strictHang: boolean;
  /** The most the shoulders rose above the hang during the attempt (upper arms). */
  maxRise: number;
  minVisibility: number;
}

/** Where the shoulders and the bar (hands) were at the last straight-arm hang. */
interface HangReference {
  shoulderY: number;
  barY: number;
  upperArm: number;
}

const freshPullUpAttempt = (): PullUpAttempt => ({ pulled: false, droppedBelowBar: false, strictHang: false, maxRise: 0, minVisibility: 1 });

interface ArmReading {
  elbow: number;
  shoulderY: number;
  wristY: number;
  upperArm: number;
  vis: number;
}

export function createPullUpCounter(config: PullUpConfig = PULL_UP): RepCounter {
  const elbowEma = createEma(config.smoothingMs);
  const heightEma = createEma(config.smoothingMs);
  const holds = createHolds(["hang", "chin", "offBar", "pull", "barUp"] as const, config.holdMs);
  const lost = createLostTracker(config.lostMs);

  let phase: RepPhase = "searching";
  let elbow: number | null = null;
  /** Nose height above the hands, in upper-arm lengths (positive = above the bar). */
  let noseAboveBar: number | null = null;
  let onBar = false;
  let noseSeen = false;
  let straightNow = false;
  let chinOverNow = false;
  let pulledUpNow = false;
  let visible = false;
  let attempt = freshPullUpAttempt();
  let hang: HangReference | null = null;

  const toSearching = () => {
    phase = "searching";
    attempt = freshPullUpAttempt();
    hang = null;
    holds.reset();
  };

  const reset = () => {
    toSearching();
    elbowEma.reset();
    heightEma.reset();
    lost.reset();
    elbow = null;
    noseAboveBar = null;
    onBar = false;
    visible = false;
  };

  /** Reads one arm if all its points are visible enough. */
  const readArm = (lm: readonly Landmark[], s: BodySide, aspectRatio: number): ArmReading | null => {
    const vis = minVisibility(lm, [s.shoulder, s.elbow, s.wrist]);
    if (vis < config.minVisibility) return null;
    const sh = lm[s.shoulder]!;
    const el = lm[s.elbow]!;
    const wr = lm[s.wrist]!;
    return {
      elbow: angleDeg(sh, el, wr, aspectRatio),
      shoulderY: sh.y,
      wristY: wr.y,
      upperArm: Math.hypot((sh.x - el.x) * aspectRatio, sh.y - el.y),
      vis,
    };
  };

  /** A pull is under way: losing the body now throws it away. */
  const inProgress = () => phase === "down" && attempt.pulled;

  /** The body was gone too long: drop any pull under way (and say so). */
  const loseBody = (events: RepCounterEvent[], timestampMs: number) => {
    if (inProgress()) events.push({ type: "NoRep", movement: "pull_up", reason: "lost_you", at: timestampMs });
    toSearching();
    elbowEma.reset();
    heightEma.reset();
    elbow = null;
    noseAboveBar = null;
    onBar = false;
  };

  /**
   * Lower bound for the upper-arm length from body parts that don't shrink
   * when the arms point at the camera: shoulder width and shoulder-to-hip.
   */
  const upperArmFloor = (lm: readonly Landmark[], aspectRatio: number): number => {
    const seen = (i: number) => (lm[i]?.visibility ?? 0) >= config.minVisibility;
    const dist = (a: Landmark, b: Landmark) => Math.hypot((a.x - b.x) * aspectRatio, a.y - b.y);
    let floor = 0;
    if (seen(LANDMARK.LEFT_SHOULDER) && seen(LANDMARK.RIGHT_SHOULDER)) {
      const width = dist(lm[LANDMARK.LEFT_SHOULDER]!, lm[LANDMARK.RIGHT_SHOULDER]!);
      floor = Math.max(floor, config.upperArmMinPerShoulderWidth * width);
    }
    for (const s of [SIDES.left, SIDES.right]) {
      if (!seen(s.shoulder) || !seen(s.hip)) continue;
      floor = Math.max(floor, config.upperArmMinPerTorso * dist(lm[s.shoulder]!, lm[s.hip]!));
    }
    return floor;
  };

  const push: RepCounter["push"] = (landmarks, timestampMs, aspectRatio) => {
    const events: RepCounterEvent[] = [];
    holds.at(timestampMs);

    // 1. Read the frame: the nose plus whichever arms are visible (front view: both).
    // Head height: the mean of the eyes and ears that are seen, else the nose.
    const seenHead = landmarks ? HEAD_POINTS.map((i) => landmarks[i]!).filter((l) => (l.visibility ?? 0) >= config.minVisibility) : [];
    const nose = landmarks?.[LANDMARK.NOSE];
    const head =
      seenHead.length > 0
        ? { y: seenHead.reduce((sum, l) => sum + l.y, 0) / seenHead.length, vis: Math.max(...seenHead.map((l) => l.visibility ?? 0)) }
        : nose
          ? { y: nose.y, vis: nose.visibility ?? 0 }
          : null;
    const arms = landmarks
      ? [readArm(landmarks, SIDES.left, aspectRatio), readArm(landmarks, SIDES.right, aspectRatio)].filter(
          (a): a is ArmReading => a !== null,
        )
      : [];
    const noseVis = head?.vis ?? 0;
    noseSeen = !!head && noseVis >= config.minVisibility;
    visible = noseSeen && arms.length > 0;

    if (!visible) {
      if (lost.missed(timestampMs)) loseBody(events, timestampMs);
      return events;
    }
    if (lost.gapTooLong(timestampMs)) loseBody(events, timestampMs);
    lost.seen(timestampMs);

    const avg = (f: (a: ArmReading) => number) => arms.reduce((sum, a) => sum + f(a), 0) / arms.length;
    // The unit for every distance below (see upperArmMinPer* in movements.ts).
    const upperArm = Math.max(avg((a) => a.upperArm), upperArmFloor(landmarks!, aspectRatio)) || 1;
    // Both hands grip the same bar, so the higher one is the better reading: at the top of a
    // pull one hand is often lost behind the head and read far too low.
    const barY = Math.min(...arms.map((a) => a.wristY));
    const shoulderY = avg((a) => a.shoulderY);
    const frameVis = Math.min(noseVis, ...arms.map((a) => a.vis));

    elbow = elbowEma.next(avg((a) => a.elbow), timestampMs);
    // y grows downward, so "above" = barY − noseY.
    noseAboveBar = heightEma.next((barY - head!.y) / upperArm, timestampMs);
    // Hanging: hands well above the shoulders (not just at head height).
    onBar = (shoulderY - barY) / upperArm >= config.onBarMargin;
    const here: HangReference = { shoulderY, barY, upperArm };
    // The bar doesn't move, and a hand misread low (hidden behind the head) must not pull it down:
    // once known, the bar only ever moves up in the picture.
    // A higher reading replaces the stored one only once it has held (a one-frame spike of the
    // wrists must not raise the bar, or the real hands would then look dropped below it).
    const barUpHeld = holds.held("barUp", hang !== null && barY < hang.barY);
    const refreshed = (next: HangReference): HangReference => ({
      ...next,
      barY: hang === null ? next.barY : next.barY < hang.barY && barUpHeld ? next.barY : hang.barY,
    });

    // The bar doesn't move: hands clearly lower than at the hang = let go (or no bar).
    const barDropped = hang !== null && (barY - hang.barY) / hang.upperArm > config.barDropMax;
    // How far the shoulders rose since the hang, in the frame and towards the hands (the smaller).
    const shoulderRise =
      hang === null
        ? 0
        : Math.min(hang.shoulderY - shoulderY, hang.shoulderY - hang.barY - (shoulderY - barY)) / hang.upperArm;

    // 2. Letting go of the bar cancels any attempt.
    if (phase !== "searching" && holds.held("offBar", barDropped)) {
      toSearching();
      return events;
    }

    // A hang is straight arms, or (seen from behind or at an angle, where the elbow angle reads
    // 20-30 degrees too bent) nearly straight arms with the hands high above the shoulders.
    const reach = (shoulderY - barY) / upperArm;
    // Not on the way up or down a pull: there the elbows pass the same angles with the body raised.
    const bodyRise = hang === null ? 0 : (hang.shoulderY - shoulderY) / hang.upperArm;
    const straightArms =
      elbow >= config.hangElbowMin ||
      (elbow >= config.hangElbowSoftMin && reach >= config.hangReachMin && bodyRise <= config.hangSoftRiseMax);
    // Arms never read straight (typical from behind): the hang couldn't be checked, so the top must be clearer.
    if (phase !== "up" && !attempt.pulled && elbow >= config.hangElbowMin) attempt.strictHang = true;
    const chinOver =
      noseAboveBar > (attempt.strictHang || phase === "up" ? config.chinOverBarMargin : config.chinOverBarSoftMargin);
    straightNow = straightArms;
    chinOverNow = chinOver;

    // 3. State machine.
    switch (phase) {
      case "searching":
        if (holds.held("hang", onBar && straightArms)) {
          phase = "down";
          attempt = freshPullUpAttempt();
          hang = here;
          holds.reset();
        }
        break;

      case "down": {
        // Held, so a one-frame elbow glitch (a bogus 20°) can't start a pull.
        if (holds.held("pull", !straightArms && elbow < config.pullStartElbowMax)) attempt.pulled = true;
        // Until the pull starts, keep the hang reference up to date.
        // Not once the body has started to rise: a pull can begin with the elbows still reading
        // straight (arms pointing at the camera), and the reference must not chase the shoulders up.
        const rising = hang !== null && (hang.shoulderY - shoulderY) / hang.upperArm > config.hangRefRiseMax;
        if (!attempt.pulled && straightArms && onBar && !rising) hang = refreshed(here);
        // The bar doesn't depend on the shoulders: raise it whenever a higher reading has held.
        else if (!attempt.pulled && straightArms && onBar && hang !== null && barUpHeld && barY < hang.barY) hang = { ...hang, barY };
        if (attempt.pulled) attempt.minVisibility = Math.min(attempt.minVisibility, frameVis);
        if (attempt.pulled) attempt.maxRise = Math.max(attempt.maxRise, shoulderRise);
        // A real pull: elbows bent AND the body went up (not just the hands coming down).
        const pulledUp = attempt.pulled && shoulderRise >= config.pullRiseMin;
        pulledUpNow = pulledUp;

        if (holds.held("chin", chinOver && pulledUp)) {
          events.push({
            type: "RepDetected",
            movement: "pull_up",
            performedAt: timestampMs,
            confidence: round2(Math.min(attempt.minVisibility, frameVis)),
          });
          phase = "up";
          attempt = freshPullUpAttempt();
          holds.reset();
        } else if (attempt.pulled && holds.held("hang", straightArms)) {
          // Pulled partway and dropped back without the chin clearing the bar. Only a real attempt
          // (the body rose) is a no-rep; bending the elbows while settling into the hang is not.
          if (attempt.maxRise >= config.noRepRiseMin) {
            events.push({ type: "NoRep", movement: "pull_up", reason: "chin_over_bar", at: timestampMs });
          }
          attempt = freshPullUpAttempt();
          holds.reset();
        }
        break;
      }

      case "up":
        if (noseAboveBar < config.chinOverBarMargin - config.belowBarMargin) attempt.droppedBelowBar = true;

        if (holds.held("hang", straightArms)) {
          // Full hang reached: ready for the next rep.
          phase = "down";
          attempt = freshPullUpAttempt();
          if (onBar) hang = refreshed(here);
          holds.reset();
        } else if (attempt.droppedBelowBar && holds.held("chin", chinOver)) {
          // Went back up without straightening the arms first.
          events.push({ type: "NoRep", movement: "pull_up", reason: "full_hang", at: timestampMs });
          attempt = freshPullUpAttempt();
          holds.reset();
        }
        break;
    }

    return events;
  };

  const snapshot = (): RepCounterSnapshot => ({
    movement: "pull_up",
    phase,
    hint:
      phase === "down"
        ? "pull_up"
        : phase === "up"
          ? "lower_down"
          : !(visible || lost.recent())
            ? "cant_see_you"
            : !onBar
              ? "get_on_bar"
              : "hang_straight",
    visible,
    elbowAngle: elbow === null ? null : Math.round(elbow),
    readout: `Elbow ${fmt(elbow, "°")} · Chin ${noseAboveBar === null ? "–" : (noseAboveBar >= 0 ? "+" : "") + noseAboveBar.toFixed(1)}`,
    why: !visible
      ? !noseSeen
        ? "can't see your face"
        : "can't see your arms"
      : phase === "searching"
        ? !onBar
          ? "hands not above shoulders"
          : !straightNow
            ? "arms aren't straight"
            : ""
        : phase === "down"
          ? !attempt.pulled
            ? "" // hanging, ready to pull: nothing is wrong
            : !pulledUpNow
              ? "shoulders haven't risen enough"
              : !chinOverNow
                ? "chin isn't over the bar"
                : ""
          : !straightNow
            ? "arms aren't straight yet"
            : "",
  });

  return { push, snapshot, reset };
}

// ---------------------------------------------------------------------------
// Air squats

interface SquatAttempt {
  /** Knees bent below descentKneeMax since the last full stand. */
  started: boolean;
  /** Hip rose clearly back above the knee while in the "down" phase. */
  rose: boolean;
  minVisibility: number;
}

const freshSquatAttempt = (): SquatAttempt => ({ started: false, rose: false, minVisibility: 1 });

export function createSquatCounter(config: SquatConfig = SQUAT): RepCounter {
  const hipEma = createEma(config.smoothingMs);
  const kneeEma = createEma(config.smoothingMs);
  const depthEma = createEma(config.smoothingMs);
  const holds = createHolds(["stand", "deep", "notUpright"] as const, config.holdMs);
  const lost = createLostTracker(config.lostMs);
  const sides = createSideTracker(config, (s) => [s.shoulder, s.hip, s.knee, s.ankle]);

  let phase: RepPhase = "searching";
  let hip: number | null = null;
  let knee: number | null = null;
  /** Hip below the knee, in thigh lengths (positive = below). */
  let depth: number | null = null;
  let upright = false;
  let standingNow = false;
  let deepNow = false;
  let visible = false;
  let attempt = freshSquatAttempt();
  /** The side the smoothing last read. */
  let smoothedSide: SideName | null = null;

  const toSearching = () => {
    phase = "searching";
    attempt = freshSquatAttempt();
    holds.reset();
  };

  const reset = () => {
    toSearching();
    hipEma.reset();
    kneeEma.reset();
    depthEma.reset();
    lost.reset();
    sides.reset();
    smoothedSide = null;
    hip = null;
    knee = null;
    depth = null;
    upright = false;
    visible = false;
  };

  /** A rep is under way: losing the body now throws it away. */
  const inProgress = () => phase === "down" || (phase === "up" && attempt.started);

  /** The body was gone too long: drop any rep under way (and say so). */
  const loseBody = (events: RepCounterEvent[], timestampMs: number) => {
    if (inProgress()) events.push({ type: "NoRep", movement: "squat", reason: "lost_you", at: timestampMs });
    toSearching();
    hipEma.reset();
    kneeEma.reset();
    depthEma.reset();
    hip = null;
    knee = null;
    depth = null;
    upright = false;
  };

  const push: RepCounter["push"] = (landmarks, timestampMs, aspectRatio) => {
    const events: RepCounterEvent[] = [];
    holds.at(timestampMs);

    // 1. Read the frame.
    const best = landmarks ? sides.pick(landmarks, timestampMs) : null;
    visible = best !== null && best.vis >= config.minVisibility;

    if (!landmarks || !best || !visible) {
      if (lost.missed(timestampMs)) loseBody(events, timestampMs);
      return events;
    }
    if (lost.gapTooLong(timestampMs)) loseBody(events, timestampMs);
    lost.seen(timestampMs);

    if (best.name !== smoothedSide) {
      // Now reading the other leg: don't blend the two in the smoothing.
      // The rep itself carries on.
      hipEma.reset();
      kneeEma.reset();
      depthEma.reset();
      smoothedSide = best.name;
    }

    const p = best.points;
    const sh = landmarks[p.shoulder]!;
    const hp = landmarks[p.hip]!;
    const kn = landmarks[p.knee]!;
    const an = landmarks[p.ankle]!;
    const thigh = Math.hypot((hp.x - kn.x) * aspectRatio, hp.y - kn.y) || 1;

    hip = hipEma.next(angleDeg(sh, hp, kn, aspectRatio), timestampMs);
    knee = kneeEma.next(angleDeg(hp, kn, an, aspectRatio), timestampMs);
    depth = depthEma.next((hp.y - kn.y) / thigh, timestampMs);
    upright = tiltFromHorizontalDeg(sh, an, aspectRatio) >= config.uprightTiltMin;

    // 2. Lying or kneeling down (not upright) cancels any attempt.
    if (phase !== "searching" && holds.held("notUpright", !upright)) {
      toSearching();
      return events;
    }

    const standing = hip >= config.standHipMin && knee >= config.standKneeMin;
    const deep = depth > config.depthMargin;
    standingNow = standing;
    deepNow = deep;
    const track = () => {
      attempt.minVisibility = Math.min(attempt.minVisibility, best.vis);
    };

    // 3. State machine.
    switch (phase) {
      case "searching":
        if (holds.held("stand", upright && standing)) {
          phase = "up";
          attempt = freshSquatAttempt();
          holds.reset();
        }
        break;

      case "up":
        if (knee < config.descentKneeMax) attempt.started = true;
        if (attempt.started) track();

        if (holds.held("deep", deep)) {
          phase = "down";
          attempt.rose = false;
          holds.reset();
        } else if (attempt.started && holds.held("stand", standing)) {
          // Stood back up without the hip passing the knee.
          events.push({ type: "NoRep", movement: "squat", reason: "go_lower", at: timestampMs });
          attempt = freshSquatAttempt();
          holds.reset();
        }
        break;

      case "down":
        track();
        if (depth < -config.riseMargin) attempt.rose = true;

        if (holds.held("stand", standing)) {
          events.push({
            type: "RepDetected",
            movement: "squat",
            performedAt: timestampMs,
            confidence: round2(attempt.minVisibility),
          });
          phase = "up";
          attempt = freshSquatAttempt();
          holds.reset();
        } else if (attempt.rose && holds.held("deep", deep)) {
          // Came partway up and squatted again without standing tall.
          events.push({ type: "NoRep", movement: "squat", reason: "stand_tall", at: timestampMs });
          attempt.rose = false;
          holds.reset();
        }
        break;
    }

    return events;
  };

  const snapshot = (): RepCounterSnapshot => ({
    movement: "squat",
    phase,
    hint:
      phase === "down"
        ? "stand_up"
        : phase === "up"
          ? "squat_down"
          : !(visible || lost.recent())
            ? "cant_see_you"
            : !upright
              ? "stand_side_on"
              : "stand_tall_to_start",
    visible,
    elbowAngle: null,
    readout: `Hip ${fmt(hip, "°")} · Knee ${fmt(knee, "°")} · Depth ${
      depth === null ? "–" : (depth >= 0 ? "+" : "") + depth.toFixed(1)
    }`,
    why: !visible
      ? "can't see shoulder, hip, knee and ankle"
      : phase === "searching"
        ? !upright
          ? "not standing upright"
          : !standingNow
            ? "hips and knees aren't extended"
            : ""
        : phase === "up"
          ? !deepNow
            ? "hip hasn't dropped far enough"
            : ""
          : !standingNow
            ? "hasn't stood back up tall yet"
            : "",
  });

  return { push, snapshot, reset };
}
