/**
 * Per-movement detection config: thresholds + the landmarks each movement needs.
 * The ONLY place angle thresholds live. Values are from the README's Rep Detection
 * table; tune them against the replay fixtures.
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

export interface MovementConfig {
  /** Landmarks that must be visible for this movement to be counted. */
  requiredLandmarks: readonly number[];
  /** Minimum landmark visibility (0–1) to trust a frame. */
  minVisibility: number;
  /** Consecutive frames needed before a state change is accepted (debounce). */
  debounceFrames: number;
  thresholds: Record<string, number>;
}

export const MOVEMENT_CONFIG: Record<Movement, MovementConfig> = {
  pull_up: {
    requiredLandmarks: [], // TODO
    minVisibility: 0.5,
    debounceFrames: 3,
    thresholds: { bottomElbowAngleMin: 150 },
  },
  push_up: {
    requiredLandmarks: [], // TODO
    minVisibility: 0.5,
    debounceFrames: 3,
    thresholds: { bottomElbowAngleMax: 90, bodyLineMin: 160, topElbowAngleMin: 155 },
  },
  squat: {
    requiredLandmarks: [], // TODO
    minVisibility: 0.5,
    debounceFrames: 3,
    thresholds: { topHipAngleMin: 165 },
  },
};
