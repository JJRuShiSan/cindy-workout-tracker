/**
 * Per-movement detection config: landmarks + thresholds.
 * The ONLY place angle thresholds live. Tune them against replay fixtures
 * and real recordings; see docs/cindy-rep-standards.md.
 */
import type { Movement } from "@/lib/cindy";

/** MediaPipe Pose landmark indices (33 total). */
export const LANDMARK = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

/** One side of the body, as seen side-on. */
export interface BodySide {
  shoulder: number;
  elbow: number;
  wrist: number;
  hip: number;
  knee: number;
  ankle: number;
}

export const SIDES: Record<"left" | "right", BodySide> = {
  left: {
    shoulder: LANDMARK.LEFT_SHOULDER,
    elbow: LANDMARK.LEFT_ELBOW,
    wrist: LANDMARK.LEFT_WRIST,
    hip: LANDMARK.LEFT_HIP,
    knee: LANDMARK.LEFT_KNEE,
    ankle: LANDMARK.LEFT_ANKLE,
  },
  right: {
    shoulder: LANDMARK.RIGHT_SHOULDER,
    elbow: LANDMARK.RIGHT_ELBOW,
    wrist: LANDMARK.RIGHT_WRIST,
    hip: LANDMARK.RIGHT_HIP,
    knee: LANDMARK.RIGHT_KNEE,
    ankle: LANDMARK.RIGHT_ANKLE,
  },
};

/**
 * Timing shared by every movement, in milliseconds (not frames) so detection
 * behaves the same at 30 fps and on a slow phone at 12 fps.
 * - holdMs 60: a condition needs two frames at 12–15 fps, three at 30 fps
 *   (as the old 3-frame debounce did). A single-frame spike can never pass:
 *   it has been held for 0 ms.
 * - lostMs 500: the same half second the old 15 frames gave at 30 fps.
 *   Shorter dropouts are bridged; longer ones drop the attempt (with a no-rep).
 * - smoothingMs 50: the old per-frame factor of 0.5 at 30 fps
 *   (1 − e^(−33/50) ≈ 0.48), now the same in real time at any frame rate
 *   (0.5 per frame used to mean ~120 ms of lag at 12 fps). Squats use less;
 *   see SQUAT.
 */
export const TIMING = {
  holdMs: 60,
  lostMs: 500,
  smoothingMs: 50,
} as const;

/**
 * Side-view movements track one side of the body. With both sides visible at
 * near-equal visibility, picking the better one every frame flip-flops and
 * restarts the rep; so keep the current side until the other is clearly
 * (0.15) more visible for 300 ms, or the current side drops out of view.
 */
export const SIDE_SWITCH = {
  margin: 0.15,
  ms: 300,
} as const;

export interface PushUpConfig {
  /** Minimum visibility (0–1) of every required landmark to trust a frame. */
  minVisibility: number;
  /** How long (ms) a condition must hold before the state changes. Must be > 0, so one noisy frame never does. */
  holdMs: number;
  /** How long (ms) without a usable body before the current attempt is dropped. */
  lostMs: number;
  /** Smoothing time constant (ms) for the angles; higher = smoother but slower. */
  smoothingMs: number;
  /** The other side must be this much more visible (0–1) before tracking switches to it. */
  sideSwitchMargin: number;
  /** …for this long (ms). Stops near-equal sides flip-flopping frame to frame. */
  sideSwitchMs: number;
  /** Elbow angle (°) at or below which the bottom of the rep is reached. */
  bottomElbowMax: number;
  /** Elbow angle (°) at or above which the arms count as locked out. */
  topElbowMin: number;
  /** Elbow angle (°) below which a descent has started (for "go lower" no-reps). */
  descentElbowMax: number;
  /** Shoulder–hip–ankle angle (°) below which the body is not straight. */
  bodyLineMin: number;
  /** Max tilt (°) of the shoulder→ankle line from horizontal to count as a plank. */
  plankTiltMax: number;
}

export const PUSH_UP: PushUpConfig = {
  minVisibility: 0.5,
  holdMs: TIMING.holdMs,
  lostMs: TIMING.lostMs,
  smoothingMs: TIMING.smoothingMs,
  bottomElbowMax: 90,
  topElbowMin: 155,
  descentElbowMax: 140,
  bodyLineMin: 160,
  plankTiltMax: 35,
  sideSwitchMargin: SIDE_SWITCH.margin,
  sideSwitchMs: SIDE_SWITCH.ms,
};

export interface PullUpConfig {
  /** Minimum visibility (0–1) of the nose and one full arm to trust a frame. */
  minVisibility: number;
  /** How long (ms) a condition must hold before the state changes. Must be > 0, so one noisy frame never does. */
  holdMs: number;
  /** How long (ms) without a usable body before the current attempt is dropped. */
  lostMs: number;
  /** Smoothing time constant (ms) for the angles and heights; higher = smoother but slower. */
  smoothingMs: number;
  /** Elbow angle (°) at or above which the arms count as straight (full hang). */
  hangElbowMin: number;
  /** Elbow angle (°) below which a pull has started (for "chin over the bar" no-reps). */
  pullStartElbowMax: number;
  /**
   * How far the nose must rise above the hands (the bar), in upper-arm lengths.
   * 0 = nose level with the hands. Upper-arm lengths keep it independent of distance.
   */
  chinOverBarMargin: number;
  /** How far the nose must drop back below the bar to count as "coming down", in upper-arm lengths. */
  belowBarMargin: number;
  /**
   * Hands must be at least this many upper-arm lengths above the shoulders to
   * count as hanging from the bar (a straight-arm hang is ~2). Hands at head
   * height (~0.5–1) don't count.
   */
  onBarMargin: number;
  /**
   * The bar doesn't move: once hanging, the hands may sit at most this many
   * upper-arm lengths below where they were at the hang. Lower = let go (or
   * no bar at all: arms just lowered), which cancels the attempt.
   */
  barDropMax: number;
  /**
   * A rep needs a real pull: the shoulders must rise at least this many
   * upper-arm lengths from the hang, both in the frame and towards the hands.
   * Chin over the bar means a rise of ~1.2 or more (shoulders go from an
   * arm's length below the hands to under a forearm below); tiptoes plus a
   * shrug stay under ~0.5; lowering the arms without a bar rises 0.
   */
  pullRiseMin: number;
  /**
   * All pull-up distances are in upper-arm lengths, measured in 2D. An arm
   * pointed at the camera looks far shorter than it is, which would inflate
   * every distance. So the upper arm used is at least this fraction of the
   * shoulder width (front view)…
   */
  upperArmMinPerShoulderWidth: number;
  /** …and of the shoulder-to-hip length (side view, or front view hanging upright). Neither shrinks when the arms point at the camera. */
  upperArmMinPerTorso: number;
}

export const PULL_UP: PullUpConfig = {
  minVisibility: 0.5,
  holdMs: TIMING.holdMs,
  lostMs: TIMING.lostMs,
  smoothingMs: TIMING.smoothingMs,
  hangElbowMin: 150,
  pullStartElbowMax: 130,
  chinOverBarMargin: 0,
  belowBarMargin: 0.3,
  onBarMargin: 1,
  barDropMax: 0.5,
  pullRiseMin: 0.75,
  // An adult upper arm is ~0.75 of the shoulder width and ~0.65 of the
  // shoulder-to-hip length. These floors sit a little below that, so a
  // properly seen arm is used as is and only a foreshortened one is floored.
  upperArmMinPerShoulderWidth: 0.6,
  upperArmMinPerTorso: 0.5,
};

export interface SquatConfig {
  /** Minimum visibility (0–1) of shoulder, hip, knee, ankle on one side to trust a frame. */
  minVisibility: number;
  /** How long (ms) a condition must hold before the state changes. Must be > 0, so one noisy frame never does. */
  holdMs: number;
  /** How long (ms) without a usable body before the current attempt is dropped. */
  lostMs: number;
  /** Smoothing time constant (ms) for the angles and depth; higher = smoother but slower. */
  smoothingMs: number;
  /** The other side must be this much more visible (0–1) before tracking switches to it. */
  sideSwitchMargin: number;
  /** …for this long (ms). Stops near-equal sides flip-flopping frame to frame. */
  sideSwitchMs: number;
  /** Hip angle (shoulder–hip–knee, °) at or above which the hips count as extended. */
  standHipMin: number;
  /** Knee angle (hip–knee–ankle, °) at or above which the knees count as extended. */
  standKneeMin: number;
  /** Knee angle (°) below which a squat has started (for "go lower" no-reps). */
  descentKneeMax: number;
  /**
   * How far the hip must drop below the knee, in thigh lengths. 0 = hip level
   * with the knee. The hip landmark is the joint centre, a little above the
   * hip crease, so 0 is a fair stand-in for "hip crease below the top of the knee".
   */
  depthMargin: number;
  /** Rising this far back above the knee (thigh lengths) counts as "coming up" for "stand tall" no-reps. */
  riseMargin: number;
  /** Min tilt (°) of the shoulder→ankle line from horizontal to count as upright (not lying down). */
  uprightTiltMin: number;
}

export const SQUAT: SquatConfig = {
  minVisibility: 0.5,
  holdMs: TIMING.holdMs,
  lostMs: TIMING.lostMs,
  // Lighter than TIMING: smoothing lag clips the ~150 ms a brisk squat spends
  // below parallel (and at full stand), so fast honest squats went uncounted,
  // worst at 12 fps. The hold and the gap between the stand and depth
  // thresholds already stop jitter from counting.
  smoothingMs: 30,
  standHipMin: 165,
  standKneeMin: 160,
  descentKneeMax: 140,
  depthMargin: 0,
  riseMargin: 0.3,
  uprightTiltMin: 45,
  sideSwitchMargin: SIDE_SWITCH.margin,
  sideSwitchMs: SIDE_SWITCH.ms,
};

/** Movements with working detection. */
export const DETECTABLE_MOVEMENTS: readonly Movement[] = ["push_up", "pull_up", "squat"];

export interface FramingConfig {
  /** Minimum visibility (0–1) for a landmark to count as seen. */
  minVisibility: number;
  /** A seen landmark must sit at least this far (fraction of the frame) inside every edge. */
  edgeMargin: number;
  /** Nose-to-ankle height (fraction of the frame) above which the phone is too close. */
  maxBodyHeight: number;
  /** Hands must be above the nose by this many shoulder-to-hip lengths to count as reaching the bar. */
  handsAboveNose: number;
  /** Frames a new result must hold before it shows, so the checks don't flicker. */
  stableFrames: number;
}

/** "Is the whole body (and the bar) in view?" on the start screen. */
export const FRAMING: FramingConfig = {
  minVisibility: 0.5,
  edgeMargin: 0.01,
  maxBodyHeight: 0.92,
  handsAboveNose: 0.15,
  stableFrames: 6,
};
