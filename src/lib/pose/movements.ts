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

export interface PushUpConfig {
  /** Minimum visibility (0–1) of every required landmark to trust a frame. */
  minVisibility: number;
  /** Consecutive frames a condition must hold before the state changes. */
  debounceFrames: number;
  /** Frames without a usable body before the current attempt is dropped. */
  lostFrames: number;
  /** EMA smoothing factor for the angles (0–1, lower = smoother). */
  smoothing: number;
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
  debounceFrames: 3,
  lostFrames: 15,
  smoothing: 0.5,
  bottomElbowMax: 90,
  topElbowMin: 155,
  descentElbowMax: 140,
  bodyLineMin: 160,
  plankTiltMax: 35,
};

export interface PullUpConfig {
  /** Minimum visibility (0–1) of the nose and one full arm to trust a frame. */
  minVisibility: number;
  /** Consecutive frames a condition must hold before the state changes. */
  debounceFrames: number;
  /** Frames without a usable body before the current attempt is dropped. */
  lostFrames: number;
  /** EMA smoothing factor for the angles and heights (0–1, lower = smoother). */
  smoothing: number;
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
  /** Hands must be above (shoulder + this many upper-arm lengths) to count as on the bar. */
  onBarMargin: number;
}

export const PULL_UP: PullUpConfig = {
  minVisibility: 0.5,
  debounceFrames: 3,
  lostFrames: 15,
  smoothing: 0.5,
  hangElbowMin: 150,
  pullStartElbowMax: 130,
  chinOverBarMargin: 0,
  belowBarMargin: 0.3,
  onBarMargin: 0.5,
};

export interface SquatConfig {
  /** Minimum visibility (0–1) of shoulder, hip, knee, ankle on one side to trust a frame. */
  minVisibility: number;
  /** Consecutive frames a condition must hold before the state changes. */
  debounceFrames: number;
  /** Frames without a usable body before the current attempt is dropped. */
  lostFrames: number;
  /** EMA smoothing factor for the angles and depth (0–1, lower = smoother). */
  smoothing: number;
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
  debounceFrames: 3,
  lostFrames: 15,
  smoothing: 0.5,
  standHipMin: 165,
  standKneeMin: 160,
  descentKneeMax: 140,
  depthMargin: 0,
  riseMargin: 0.3,
  uprightTiltMin: 45,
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
