/**
 * Rep counting: an up ⇄ down state machine per movement.
 * Landmarks in, rep events out. Pure: no React, no I/O, no timers;
 * the caller passes each frame's timestamp and the video's aspect ratio.
 *
 * Push-up (side view):
 *   searching ──(in plank, arms locked out)──▶ up
 *   up ──(elbow ≤ 90°)──▶ down
 *   down ──(elbow ≥ 155°)──▶ up        ⇒ RepDetected (or NoRep if the body sagged)
 *   up ──(partway down, back up)──▶ up ⇒ NoRep "go_lower"
 *
 * Pull-up (front or side view, bar = the hands):
 *   searching ──(hands on bar, arms straight)──▶ down
 *   down ──(nose above the hands)──▶ up         ⇒ RepDetected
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
 * Hysteresis between the thresholds plus a frame debounce stops jitter from
 * double counting.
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
  | "stand_tall";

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

/** Consecutive-frame counters: a condition only "holds" after N frames in a row. */
function createStreaks<K extends string>(keys: readonly K[], debounceFrames: number) {
  const counts = Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
  return {
    held(key: K, condition: boolean): boolean {
      counts[key] = condition ? counts[key] + 1 : 0;
      return counts[key] >= debounceFrames;
    },
    reset() {
      for (const k of keys) counts[k] = 0;
    },
  };
}

/** Tracks short dropouts (bridged) vs. losing the body (attempt dropped). */
function createLostTracker(maxLostFrames: number) {
  let lost = maxLostFrames + 1; // start as "can't see you"
  return {
    seen() {
      lost = 0;
    },
    /** Returns true once the body has been missing long enough to give up. */
    missed(): boolean {
      lost++;
      return lost > maxLostFrames;
    },
    /** Still within a short dropout (or currently visible). */
    recent: () => lost <= maxLostFrames,
    reset() {
      lost = maxLostFrames + 1;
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
  };
  return { push: () => [], snapshot: () => ({ ...snap }), reset: () => undefined };
}

// ---------------------------------------------------------------------------
// Push-ups

interface PushUpAttempt {
  /** The elbow went below descentElbowMax. */
  started: boolean;
  minBody: number;
  minVisibility: number;
}

const freshPushUpAttempt = (): PushUpAttempt => ({ started: false, minBody: 180, minVisibility: 1 });

export function createPushUpCounter(config: PushUpConfig = PUSH_UP): RepCounter {
  const elbowEma = createEma(config.smoothing);
  const bodyEma = createEma(config.smoothing);
  const streaks = createStreaks(["top", "bottom", "notPlank"] as const, config.debounceFrames);
  const lost = createLostTracker(config.lostFrames);

  let phase: RepPhase = "searching";
  let side: "left" | "right" | null = null;
  let elbow: number | null = null;
  let body: number | null = null;
  let inPlank = false;
  let visible = false;
  let attempt = freshPushUpAttempt();

  const toSearching = () => {
    phase = "searching";
    attempt = freshPushUpAttempt();
    streaks.reset();
  };

  const reset = () => {
    toSearching();
    elbowEma.reset();
    bodyEma.reset();
    lost.reset();
    side = null;
    elbow = null;
    body = null;
    inPlank = false;
    visible = false;
  };

  /** Pick the body side the camera sees better. */
  const bestSide = (lm: readonly Landmark[]) => {
    const ids = (s: BodySide) => [s.shoulder, s.elbow, s.wrist, s.hip, s.ankle];
    const left = minVisibility(lm, ids(SIDES.left));
    const right = minVisibility(lm, ids(SIDES.right));
    return left >= right
      ? { name: "left" as const, points: SIDES.left, vis: left }
      : { name: "right" as const, points: SIDES.right, vis: right };
  };

  const push: RepCounter["push"] = (landmarks, timestampMs, aspectRatio) => {
    const events: RepCounterEvent[] = [];

    // 1. Read the frame.
    const best = landmarks ? bestSide(landmarks) : null;
    visible = best !== null && best.vis >= config.minVisibility;

    if (!landmarks || !best || !visible) {
      if (lost.missed()) {
        toSearching();
        elbow = null;
        body = null;
        inPlank = false;
      }
      return events; // briefly hold state through short dropouts
    }
    lost.seen();

    if (side !== best.name) {
      // Switching sides mid-rep would mix two different arms: start over.
      side = best.name;
      elbowEma.reset();
      bodyEma.reset();
      if (phase !== "searching") toSearching();
    }

    const p = best.points;
    const lm = landmarks;
    elbow = elbowEma.next(angleDeg(lm[p.shoulder]!, lm[p.elbow]!, lm[p.wrist]!, aspectRatio));
    body = bodyEma.next(angleDeg(lm[p.shoulder]!, lm[p.hip]!, lm[p.ankle]!, aspectRatio));
    inPlank = tiltFromHorizontalDeg(lm[p.shoulder]!, lm[p.ankle]!, aspectRatio) <= config.plankTiltMax;

    // 2. Leaving the plank (standing up, kneeling) cancels any attempt.
    if (phase !== "searching" && streaks.held("notPlank", !inPlank)) {
      toSearching();
      return events;
    }

    const lockedOut = elbow >= config.topElbowMin;
    const track = () => {
      attempt.minBody = Math.min(attempt.minBody, body!);
      attempt.minVisibility = Math.min(attempt.minVisibility, best.vis);
    };

    // 3. State machine.
    switch (phase) {
      case "searching":
        if (streaks.held("top", inPlank && lockedOut)) {
          phase = "up";
          attempt = freshPushUpAttempt();
          streaks.reset();
        }
        break;

      case "up":
        if (elbow < config.descentElbowMax) attempt.started = true;
        if (attempt.started) track();

        if (streaks.held("bottom", elbow <= config.bottomElbowMax)) {
          phase = "down";
          streaks.reset();
        } else if (attempt.started && streaks.held("top", lockedOut)) {
          // Came back up without reaching the bottom.
          events.push({ type: "NoRep", movement: "push_up", reason: "go_lower", at: timestampMs });
          attempt = freshPushUpAttempt();
          streaks.reset();
        }
        break;

      case "down":
        track();
        if (streaks.held("top", lockedOut)) {
          events.push(
            attempt.minBody >= config.bodyLineMin
              ? {
                  type: "RepDetected",
                  movement: "push_up",
                  performedAt: timestampMs,
                  confidence: round2(attempt.minVisibility),
                }
              : { type: "NoRep", movement: "push_up", reason: "keep_body_straight", at: timestampMs },
          );
          phase = "up";
          attempt = freshPushUpAttempt();
          streaks.reset();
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
    readout: `Elbow ${fmt(elbow, "°")} · Body ${fmt(body, "°")}`,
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
  minVisibility: number;
}

const freshPullUpAttempt = (): PullUpAttempt => ({ pulled: false, droppedBelowBar: false, minVisibility: 1 });

interface ArmReading {
  elbow: number;
  shoulderY: number;
  wristY: number;
  upperArm: number;
  vis: number;
}

export function createPullUpCounter(config: PullUpConfig = PULL_UP): RepCounter {
  const elbowEma = createEma(config.smoothing);
  const heightEma = createEma(config.smoothing);
  const streaks = createStreaks(["hang", "chin", "offBar"] as const, config.debounceFrames);
  const lost = createLostTracker(config.lostFrames);

  let phase: RepPhase = "searching";
  let elbow: number | null = null;
  /** Nose height above the hands, in upper-arm lengths (positive = above the bar). */
  let noseAboveBar: number | null = null;
  let onBar = false;
  let visible = false;
  let attempt = freshPullUpAttempt();

  const toSearching = () => {
    phase = "searching";
    attempt = freshPullUpAttempt();
    streaks.reset();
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

  const push: RepCounter["push"] = (landmarks, timestampMs, aspectRatio) => {
    const events: RepCounterEvent[] = [];

    // 1. Read the frame: the nose plus whichever arms are visible (front view: both).
    const nose = landmarks?.[LANDMARK.NOSE];
    const arms = landmarks
      ? [readArm(landmarks, SIDES.left, aspectRatio), readArm(landmarks, SIDES.right, aspectRatio)].filter(
          (a): a is ArmReading => a !== null,
        )
      : [];
    const noseVis = nose?.visibility ?? 0;
    visible = !!nose && noseVis >= config.minVisibility && arms.length > 0;

    if (!visible) {
      if (lost.missed()) {
        toSearching();
        elbow = null;
        noseAboveBar = null;
        onBar = false;
      }
      return events;
    }
    lost.seen();

    const avg = (f: (a: ArmReading) => number) => arms.reduce((sum, a) => sum + f(a), 0) / arms.length;
    const upperArm = avg((a) => a.upperArm) || 1;
    const barY = avg((a) => a.wristY);
    const shoulderY = avg((a) => a.shoulderY);
    const frameVis = Math.min(noseVis, ...arms.map((a) => a.vis));

    elbow = elbowEma.next(avg((a) => a.elbow));
    // y grows downward, so "above" = barY − noseY.
    noseAboveBar = heightEma.next((barY - nose!.y) / upperArm);
    onBar = barY < shoulderY + config.onBarMargin * upperArm;

    // 2. Letting go of the bar (hands drop below the shoulders) cancels any attempt.
    if (phase !== "searching" && streaks.held("offBar", !onBar)) {
      toSearching();
      return events;
    }

    const straightArms = elbow >= config.hangElbowMin;
    const chinOver = noseAboveBar > config.chinOverBarMargin;

    // 3. State machine.
    switch (phase) {
      case "searching":
        if (streaks.held("hang", onBar && straightArms)) {
          phase = "down";
          attempt = freshPullUpAttempt();
          streaks.reset();
        }
        break;

      case "down":
        if (elbow < config.pullStartElbowMax) attempt.pulled = true;
        if (attempt.pulled) attempt.minVisibility = Math.min(attempt.minVisibility, frameVis);

        if (streaks.held("chin", chinOver)) {
          events.push({
            type: "RepDetected",
            movement: "pull_up",
            performedAt: timestampMs,
            confidence: round2(Math.min(attempt.minVisibility, frameVis)),
          });
          phase = "up";
          attempt = freshPullUpAttempt();
          streaks.reset();
        } else if (attempt.pulled && streaks.held("hang", straightArms)) {
          // Pulled partway and dropped back without the chin clearing the bar.
          events.push({ type: "NoRep", movement: "pull_up", reason: "chin_over_bar", at: timestampMs });
          attempt = freshPullUpAttempt();
          streaks.reset();
        }
        break;

      case "up":
        if (noseAboveBar < -config.belowBarMargin) attempt.droppedBelowBar = true;

        if (streaks.held("hang", straightArms)) {
          // Full hang reached: ready for the next rep.
          phase = "down";
          attempt = freshPullUpAttempt();
          streaks.reset();
        } else if (attempt.droppedBelowBar && streaks.held("chin", chinOver)) {
          // Went back up without straightening the arms first.
          events.push({ type: "NoRep", movement: "pull_up", reason: "full_hang", at: timestampMs });
          attempt = freshPullUpAttempt();
          streaks.reset();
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
  const hipEma = createEma(config.smoothing);
  const kneeEma = createEma(config.smoothing);
  const depthEma = createEma(config.smoothing);
  const streaks = createStreaks(["stand", "deep", "notUpright"] as const, config.debounceFrames);
  const lost = createLostTracker(config.lostFrames);

  let phase: RepPhase = "searching";
  let side: "left" | "right" | null = null;
  let hip: number | null = null;
  let knee: number | null = null;
  /** Hip below the knee, in thigh lengths (positive = below). */
  let depth: number | null = null;
  let upright = false;
  let visible = false;
  let attempt = freshSquatAttempt();

  const toSearching = () => {
    phase = "searching";
    attempt = freshSquatAttempt();
    streaks.reset();
  };

  const reset = () => {
    toSearching();
    hipEma.reset();
    kneeEma.reset();
    depthEma.reset();
    lost.reset();
    side = null;
    hip = null;
    knee = null;
    depth = null;
    upright = false;
    visible = false;
  };

  const bestSide = (lm: readonly Landmark[]) => {
    const ids = (s: BodySide) => [s.shoulder, s.hip, s.knee, s.ankle];
    const left = minVisibility(lm, ids(SIDES.left));
    const right = minVisibility(lm, ids(SIDES.right));
    return left >= right
      ? { name: "left" as const, points: SIDES.left, vis: left }
      : { name: "right" as const, points: SIDES.right, vis: right };
  };

  const push: RepCounter["push"] = (landmarks, timestampMs, aspectRatio) => {
    const events: RepCounterEvent[] = [];

    // 1. Read the frame.
    const best = landmarks ? bestSide(landmarks) : null;
    visible = best !== null && best.vis >= config.minVisibility;

    if (!landmarks || !best || !visible) {
      if (lost.missed()) {
        toSearching();
        hip = null;
        knee = null;
        depth = null;
        upright = false;
      }
      return events;
    }
    lost.seen();

    if (side !== best.name) {
      side = best.name;
      hipEma.reset();
      kneeEma.reset();
      depthEma.reset();
      if (phase !== "searching") toSearching();
    }

    const p = best.points;
    const sh = landmarks[p.shoulder]!;
    const hp = landmarks[p.hip]!;
    const kn = landmarks[p.knee]!;
    const an = landmarks[p.ankle]!;
    const thigh = Math.hypot((hp.x - kn.x) * aspectRatio, hp.y - kn.y) || 1;

    hip = hipEma.next(angleDeg(sh, hp, kn, aspectRatio));
    knee = kneeEma.next(angleDeg(hp, kn, an, aspectRatio));
    depth = depthEma.next((hp.y - kn.y) / thigh);
    upright = tiltFromHorizontalDeg(sh, an, aspectRatio) >= config.uprightTiltMin;

    // 2. Lying or kneeling down (not upright) cancels any attempt.
    if (phase !== "searching" && streaks.held("notUpright", !upright)) {
      toSearching();
      return events;
    }

    const standing = hip >= config.standHipMin && knee >= config.standKneeMin;
    const deep = depth > config.depthMargin;
    const track = () => {
      attempt.minVisibility = Math.min(attempt.minVisibility, best.vis);
    };

    // 3. State machine.
    switch (phase) {
      case "searching":
        if (streaks.held("stand", upright && standing)) {
          phase = "up";
          attempt = freshSquatAttempt();
          streaks.reset();
        }
        break;

      case "up":
        if (knee < config.descentKneeMax) attempt.started = true;
        if (attempt.started) track();

        if (streaks.held("deep", deep)) {
          phase = "down";
          attempt.rose = false;
          streaks.reset();
        } else if (attempt.started && streaks.held("stand", standing)) {
          // Stood back up without the hip passing the knee.
          events.push({ type: "NoRep", movement: "squat", reason: "go_lower", at: timestampMs });
          attempt = freshSquatAttempt();
          streaks.reset();
        }
        break;

      case "down":
        track();
        if (depth < -config.riseMargin) attempt.rose = true;

        if (streaks.held("stand", standing)) {
          events.push({
            type: "RepDetected",
            movement: "squat",
            performedAt: timestampMs,
            confidence: round2(attempt.minVisibility),
          });
          phase = "up";
          attempt = freshSquatAttempt();
          streaks.reset();
        } else if (attempt.rose && streaks.held("deep", deep)) {
          // Came partway up and squatted again without standing tall.
          events.push({ type: "NoRep", movement: "squat", reason: "stand_tall", at: timestampMs });
          attempt.rose = false;
          streaks.reset();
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
  });

  return { push, snapshot, reset };
}
