# CindyTracker — Schema Reference

Source: `db/migrations/1764814800000_init-cindy-schema.js` (DDL) and `src/db/schema/` (Drizzle mirror).

## Enums

| Enum | Values |
|---|---|
| `workout_status` | `in_progress`, `completed`, `abandoned` |
| `workout_scaling` | `rx`, `scaled` |
| `movement` | `pull_up`, `push_up`, `squat` |

## `users`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | = `auth.users.id`, FK with cascade delete |
| `display_name` | text null | 1–60 chars |
| `welcome_sent_at` | timestamptz null | Set once when the welcome email is claimed |
| `created_at`, `updated_at` | timestamptz | `updated_at` via trigger |

Rows are inserted by `on_auth_user_created` (on `auth.users`), copying `raw_user_meta_data.display_name`.

## `workouts`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` |
| `user_id` | uuid FK → users | cascade |
| `status` | workout_status | default `in_progress` |
| `scaling` | workout_scaling | default `rx` |
| `notes` | text null | ≤ 500 chars |
| `time_cap_seconds` | int | default 1200, > 0 |
| `started_at` | timestamptz | default `now()`; the clock's source of truth |
| `ended_at` | timestamptz null | null iff `in_progress` |
| `total_reps` | int | trigger-maintained, ≥ 0 |
| `created_at`, `updated_at` | timestamptz | |

Indexes: `idx_workouts_user_started (user_id, started_at)`, unique partial `uq_workouts_one_in_progress_per_user (user_id) WHERE status = 'in_progress'`.

## `set_events`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `workout_id` | uuid FK → workouts | cascade |
| `movement` | movement | must match `cindy_expected_movement(total_reps)` |
| `reps` | int | > 0; full set = set size, partial < set size |
| `is_partial` | bool | only the final event |
| `created_at` | timestamptz | `clock_timestamp()` so events in one transaction stay ordered |
| `voided_at` | timestamptz null | set by undo; voided rows don't count |

Index: `idx_set_events_workout_created (workout_id, created_at)`.

## Functions and triggers

| Name | When | Does |
|---|---|---|
| `cindy_set_size(movement)` | — | 5 / 10 / 15 |
| `cindy_expected_movement(total)` | — | `total % 30`: 0–4 pull-up, 5–14 push-up, 15–29 squat |
| `trg_check_set_order` | BEFORE INSERT on set_events | Locks the workout; rejects closed workouts, events after a partial, wrong movement, wrong reps, full sets after cap + 15 s |
| `trg_guard_set_event_update` | BEFORE UPDATE on set_events | Only `voided_at` null → value, once, while in progress |
| `trg_sync_total_reps` | AFTER INSERT / UPDATE OF voided_at | Recomputes `workouts.total_reps` |
| `trg_users_updated_at`, `trg_workouts_updated_at` | BEFORE UPDATE | Touch `updated_at` |
| `on_auth_user_created` | AFTER INSERT on auth.users | Creates `public.users` row |

Rule violations raise SQLSTATE `23514` (check_violation); the API maps them to `409 conflict`.

## RLS

Enabled on all tables. `authenticated` users may read/update their own `users` row and do anything with their own `workouts` and those workouts' `set_events`. The app server connects as a privileged role (bypasses RLS) and scopes every query by `user_id` itself.

## API

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/workouts` | — | `WorkoutDto[]` |
| POST | `/api/workouts` | `{ scaling, notes? }` | `WorkoutDto` (409 + `{ workoutId }` if one is open) |
| GET | `/api/workouts/stats` | — | `WorkoutStatsDto` |
| GET | `/api/workouts/:id` | — | `WorkoutDetailDto` |
| PATCH | `/api/workouts/:id` | `{ action: "finish", partialReps }` \| `{ action: "abandon" }` | `WorkoutDetailDto` |
| POST | `/api/workouts/:id/sets` | `{ movement, afterTotalReps }` | `WorkoutDetailDto` |
| PATCH | `/api/workouts/:id/sets` | `{ afterTotalReps? }` (undo) | `WorkoutDetailDto` |
| GET / PATCH | `/api/users/me` | `{ displayName }` | `UserDto` |

All responses use `{ ok: true, data } | { ok: false, error: { code, message, details? } }`.
