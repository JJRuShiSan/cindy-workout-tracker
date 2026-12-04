/** HTTP envelope and DTOs shared by route handlers and the browser api wrapper. */

import type { Movement, Score } from "@/lib/cindy";

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  details?: unknown;
}

export type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: ApiErrorBody };

/** Every `error.code` the API can answer with, so hooks can branch on it. */
export type ApiErrorCode =
  | "unauthorized"
  | "invalid_input"
  | "not_found"
  /** CT001: the rep isn't the movement Cindy expects at this point. */
  | "rep_out_of_order"
  /** CT002: the rep is outside the time cap, or arrived after the grace period. */
  | "time_cap_exceeded"
  /** CT003: reps can only be logged while the workout is live. */
  | "workout_not_live"
  /** CT004: reps are append-only; only the allowed voids are accepted. */
  | "rep_change_not_allowed"
  /** CT006 or CT005: not a valid status change for this workout. */
  | "invalid_workout_change"
  /** Another workout is already in progress. */
  | "workout_in_progress"
  | "conflict"
  /** Client only: the request never reached the server, or the answer wasn't an envelope. */
  /** The Auth server couldn't be reached; retry. */
  | "service_unavailable"
  | "network_error"
  | "bad_response"
  | "internal_error";

export type WorkoutStatus = "setup" | "in_progress" | "completed" | "abandoned";
export type WorkoutScaling = "rx" | "scaled";
export type RepSource = "camera" | "manual";
export type VoidedReason = "manual_undo" | "review";
export type WorkoutAction = "start" | "finish" | "abandon";

/** Timestamps are ISO 8601 strings. */
export interface WorkoutDto {
  id: string;
  status: WorkoutStatus;
  scaling: WorkoutScaling;
  notes: string | null;
  timeCapSeconds: number;
  startedAt: string | null;
  endedAt: string | null;
  /** Non-voided reps, maintained by the database. */
  totalReps: number;
  score: Score;
  createdAt: string;
}

export interface RepEventDto {
  id: string;
  clientEventId: string;
  movement: Movement;
  source: RepSource;
  /** Lowest landmark visibility during the rep (0–1); null for manual reps. */
  confidence: number | null;
  performedAt: string;
  createdAt: string;
  voidedAt: string | null;
  voidedReason: VoidedReason | null;
}

export interface WorkoutDetailDto extends WorkoutDto {
  /** Every rep, voided included, in the order they count. */
  reps: RepEventDto[];
  /** The server's clock when this answer was made, to correct the countdown for a phone's clock drift. */
  serverTime: string;
}

/** Answer to logging or voiding reps. */
export interface RepsResultDto {
  totalReps: number;
  score: Score;
  reps: RepEventDto[];
}

export interface PersonalRecordDto {
  workoutId: string;
  totalReps: number;
  score: Score;
  startedAt: string;
}

export interface TrendPointDto {
  workoutId: string;
  scaling: WorkoutScaling;
  totalReps: number;
  startedAt: string;
}

export interface WorkoutStatsDto {
  /** Best completed attempt for each scaling; the earliest one wins a tie. */
  prs: Record<WorkoutScaling, PersonalRecordDto | null>;
  /** Completed attempts, oldest first (the most recent ones only). */
  trend: TrendPointDto[];
  completedCount: number;
}

export interface UserDto {
  id: string;
  email: string | null;
  displayName: string | null;
  createdAt: string;
}
