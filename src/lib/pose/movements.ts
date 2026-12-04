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

/** Movements with working detection. The others are counted by hand for now. */
export const DETECTABLE_MOVEMENTS: readonly Movement[] = ["push_up", "pull_up"];
