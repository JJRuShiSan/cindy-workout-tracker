/** HTTP envelope shared by route handlers and the browser api wrapper. */

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: ApiErrorBody };

// TODO: add DTOs (WorkoutDto, RepEventDto, WorkoutStatsDto, UserDto, …).
