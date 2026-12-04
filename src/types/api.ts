/**
 * HTTP envelope + API DTOs. Dates cross the wire as ISO strings.
 */

export type ApiErrorCode =
  | "bad_request"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "validation_error"
  | "internal_error";

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  details?: unknown;
}

export type ApiSuccess<T> = { ok: true; data: T };
export type ApiFailure = { ok: false; error: ApiErrorBody };
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

// ---------- DTOs ----------

export type MovementDto = "pull_up" | "push_up" | "squat";
export type WorkoutStatusDto = "in_progress" | "completed" | "abandoned";
export type WorkoutScalingDto = "rx" | "scaled";

export interface WorkoutDto {
  id: string;
  status: WorkoutStatusDto;
  scaling: WorkoutScalingDto;
  notes: string | null;
  timeCapSeconds: number;
  startedAt: string;
  endedAt: string | null;
  totalReps: number;
}

export interface SetEventDto {
  id: string;
  movement: MovementDto;
  reps: number;
  isPartial: boolean;
  createdAt: string;
  voidedAt: string | null;
}

export interface WorkoutDetailDto extends WorkoutDto {
  events: SetEventDto[];
  /** Seconds per completed round. */
  roundSplits: number[];
  /** Server clock at response time, so the client can correct for skew. */
  serverNow: string;
}

export interface PersonalRecordDto {
  workoutId: string;
  totalReps: number;
  startedAt: string;
}

export interface WorkoutStatsDto {
  prs: { rx: PersonalRecordDto | null; scaled: PersonalRecordDto | null };
  lastCompleted: WorkoutDto | null;
  inProgress: WorkoutDto | null;
  completedCount: number;
  /** Completed attempts, oldest first. */
  trend: { workoutId: string; startedAt: string; totalReps: number; scaling: WorkoutScalingDto }[];
}

export interface UserDto {
  id: string;
  email: string | null;
  displayName: string | null;
  createdAt: string;
}
