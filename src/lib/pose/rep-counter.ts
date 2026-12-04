/**
 * Rep counting: an up ⇄ down state machine per movement.
 * Landmarks in, rep events out. Pure: no React, no I/O, no timers;
 * the caller passes each frame's timestamp and the video's aspect ratio.
 *
 * Push-up cycle (side view):
 *
 *   searching ──(in plank, arms locked out)──▶ up
 *   up ──(elbow ≤ 90°)──▶ down
 *   down ──(elbow ≥ 155°)──▶ up   ⇒ RepDetected (or NoRep if the body sagged)
 *   up ──(went partway down, came back up)──▶ up   ⇒ NoRep "go_lower"
 *
 * The gap between 90° and 155° (hysteresis) plus the frame debounce stops
 * jitter from double counting.
 */
import type { Movement } from "@/lib/cindy";
import {
  angleDeg,
  createEma,
  minVisibility,
  tiltFromHorizontalDeg,
  type Landmark,
} from "./geometry";
import { PUSH_UP, SIDES, type BodySide, type PushUpConfig } from "./movements";

export type NoRepReason = "go_lower" | "keep_body_straight";

export type RepCounterEvent =
  | { type: "RepDetected"; movement: Movement; performedAt: number; confidence: number }
  | { type: "NoRep"; movement: Movement; reason: NoRepReason; at: number };

export type RepPhase = "searching" | "up" | "down";

/** What to tell the athlete right now. */
export type RepHint =
  | "manual" // this movement has no detection yet
  | "cant_see_you"
  | "get_in_position"
  | "straighten_arms"
  | "go_down"
  | "push_up";

export interface RepCounterSnapshot {
  movement: Movement;
  phase: RepPhase;
  hint: RepHint;
  side: "left" | "right" | null;
  /** Smoothed angles in degrees, null when the body isn't visible. */
  elbowAngle: number | null;
  bodyAngle: number | null;
  inPlank: boolean;
  visible: boolean;
}

export interface RepCounter {
  /** Feed one frame (null = no person found). Returns the events it produced. */
  push(landmarks: readonly Landmark[] | null, timestampMs: number, aspectRatio: number): RepCounterEvent[];
  /** Current state, for the UI and debugging. */
  snapshot(): RepCounterSnapshot;
  reset(): void;
}

export function createRepCounter(movement: Movement): RepCounter {
  if (movement === "push_up") return createPushUpCounter();
  return createManualCounter(movement);
}

/** Placeholder for movements without detection: never emits events. */
function createManualCounter(movement: Movement): RepCounter {
  const snap: RepCounterSnapshot = {
    movement,
    phase: "searching",
    hint: "manual",
    side: null,
    elbowAngle: null,
    bodyAngle: null,
    inPlank: false,
    visible: false,
  };
  return { push: () => [], snapshot: () => ({ ...snap }), reset: () => undefined };
}

interface Attempt {
  /** The elbow went below descentElbowMax. */
  started: boolean;
  minElbow: number;
  minBody: number;
  minVisibility: number;
}

const freshAttempt = (): Attempt => ({
  started: false,
  minElbow: 180,
  minBody: 180,
  minVisibility: 1,
});

export function createPushUpCounter(config: PushUpConfig = PUSH_UP): RepCounter {
  const elbowEma = createEma(config.smoothing);
  const bodyEma = createEma(config.smoothing);

  let phase: RepPhase = "searching";
  let side: "left" | "right" | null = null;
  let elbow: number | null = null;
  let body: number | null = null;
  let inPlank = false;
  let visible = false;
  let lostFrames = config.lostFrames + 1; // start as "can't see you"
  let attempt = freshAttempt();
  const streaks = { top: 0, bottom: 0, notPlank: 0 };

  /** Count consecutive frames where `condition` holds; true once it reaches the debounce. */
  const held = (key: keyof typeof streaks, condition: boolean): boolean => {
    streaks[key] = condition ? streaks[key] + 1 : 0;
    return streaks[key] >= config.debounceFrames;
  };

  const resetStreaks = () => {
    streaks.top = 0;
    streaks.bottom = 0;
    streaks.notPlank = 0;
  };

  const toSearching = () => {
    phase = "searching";
    attempt = freshAttempt();
    resetStreaks();
  };

  const reset = () => {
    toSearching();
    elbowEma.reset();
    bodyEma.reset();
    side = null;
    elbow = null;
    body = null;
    inPlank = false;
    visible = false;
    lostFrames = config.lostFrames + 1;
  };

  /** Pick the body side the camera sees best. */
  const bestSide = (lm: readonly Landmark[]): { name: "left" | "right"; points: BodySide; vis: number } => {
    const ids = (s: BodySide) => [s.shoulder, s.elbow, s.wrist, s.hip, s.ankle];
    const left = minVisibility(lm, ids(SIDES.left));
    const right = minVisibility(lm, ids(SIDES.right));
    return left >= right
      ? { name: "left", points: SIDES.left, vis: left }
      : { name: "right", points: SIDES.right, vis: right };
  };

  const push: RepCounter["push"] = (landmarks, timestampMs, aspectRatio) => {
    const events: RepCounterEvent[] = [];

    // 1. Read the frame.
    const best = landmarks ? bestSide(landmarks) : null;
    visible = best !== null && best.vis >= config.minVisibility;

    if (!landmarks || !best || !visible) {
      lostFrames++;
      if (lostFrames > config.lostFrames) {
        toSearching();
        elbow = null;
        body = null;
        inPlank = false;
      }
      return events; // briefly hold state through short dropouts
    }
    lostFrames = 0;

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
    if (phase !== "searching" && held("notPlank", !inPlank)) {
      toSearching();
      return events;
    }

    const lockedOut = elbow >= config.topElbowMin;

    // 3. State machine.
    switch (phase) {
      case "searching": {
        if (held("top", inPlank && lockedOut)) {
          phase = "up";
          attempt = freshAttempt();
          resetStreaks();
        }
        break;
      }

      case "up": {
        if (elbow < config.descentElbowMax) attempt.started = true;
        if (attempt.started) track(attempt, elbow, body, best.vis);

        if (held("bottom", elbow <= config.bottomElbowMax)) {
          phase = "down";
          resetStreaks();
        } else if (attempt.started && held("top", lockedOut)) {
          // Came back up without reaching the bottom.
          events.push({ type: "NoRep", movement: "push_up", reason: "go_lower", at: timestampMs });
          attempt = freshAttempt();
          resetStreaks();
        }
        break;
      }

      case "down": {
        track(attempt, elbow, body, best.vis);
        if (held("top", lockedOut)) {
          if (attempt.minBody >= config.bodyLineMin) {
            events.push({
              type: "RepDetected",
              movement: "push_up",
              performedAt: timestampMs,
              confidence: round2(attempt.minVisibility),
            });
          } else {
            events.push({
              type: "NoRep",
              movement: "push_up",
              reason: "keep_body_straight",
              at: timestampMs,
            });
          }
          phase = "up";
          attempt = freshAttempt();
          resetStreaks();
        }
        break;
      }
    }

    return events;
  };

  const snapshot = (): RepCounterSnapshot => ({
    movement: "push_up",
    phase,
    hint: hintFor(phase, visible || lostFrames <= config.lostFrames, inPlank),
    side,
    elbowAngle: elbow === null ? null : Math.round(elbow),
    bodyAngle: body === null ? null : Math.round(body),
    inPlank,
    visible,
  });

  return { push, snapshot, reset };
}

function track(attempt: Attempt, elbow: number, body: number, vis: number) {
  attempt.minElbow = Math.min(attempt.minElbow, elbow);
  attempt.minBody = Math.min(attempt.minBody, body);
  attempt.minVisibility = Math.min(attempt.minVisibility, vis);
}

function hintFor(phase: RepPhase, visible: boolean, inPlank: boolean): RepHint {
  if (phase === "down") return "push_up";
  if (phase === "up") return "go_down";
  if (!visible) return "cant_see_you";
  if (!inPlank) return "get_in_position";
  return "straighten_arms";
}

const round2 = (n: number) => Math.round(n * 100) / 100;
