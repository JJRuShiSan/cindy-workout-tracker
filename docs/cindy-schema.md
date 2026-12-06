# CindyTracker — Schema Reference

Source of truth: `db/migrations/` (applied with `npm run db:migrate`). The Drizzle
mirror in `src/db/schema/` is kept in sync by hand.

## Access model

- The app reads and writes **only through its own server** (route handlers → services → Drizzle).
  Drizzle connects as the table owner, so **RLS does not apply to it**: every service query must be scoped by `userId`.
- The Supabase Data API roles (`anon`, `authenticated`) have **no** table or function access (revoked in the migration).
- RLS is enabled on every table, with "own rows only" policies, as a second line of defence in case access is ever granted.
- Supabase Auth (sign-up, sessions) works separately and doesn't need table access.

## Enums

| Enum | Values |
|---|---|
| `workout_status` | `setup`, `in_progress`, `completed`, `abandoned` |
| `workout_scaling` | `rx`, `scaled` |
| `movement` | `pull_up`, `push_up`, `squat` |
| `rep_source` | `camera`, `manual` |
| `voided_reason` | `manual_undo`, `review` |

## users

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | = `auth.users.id`, cascades on account deletion |
| `display_name` | text | from sign-up metadata `display_name`, if given |
| `welcome_sent_at` | timestamptz | set once the welcome email is sent |
| `created_at` | timestamptz | |

Rows are created by `trg_on_auth_user_created` on `auth.users`, never by the app.

## workouts

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid → users | cannot change |
| `status` | workout_status | default `setup` |
| `scaling` | workout_scaling | default `rx`; fixed once started |
| `notes` | text | |
| `time_cap_seconds` | integer | default 1200; fixed once started |
| `started_at` | timestamptz | set by the server when status becomes `in_progress` |
| `ended_at` | timestamptz | set by the server when status becomes `completed` / `abandoned` |
| `total_reps` | integer | **trigger-maintained**; never write it |
| `created_at` | timestamptz | |

- Status: `setup → in_progress → completed | abandoned`, or `setup → abandoned`. Nothing else.
- A workout must be created in `setup` with no times and no reps.
- `uq_workouts_one_in_progress_per_user`: at most one `in_progress` workout per user.
- Index `ix_workouts_user_created (user_id, created_at desc)` for history.
- Score: `rounds = total_reps / 30`, `extra = total_reps % 30` (see `src/lib/cindy.ts`).

## rep_events

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `workout_id` | uuid → workouts | |
| `client_event_id` | uuid | made by the phone; unique per workout |
| `movement` | movement | must be the one Cindy expects next |
| `source` | rep_source | |
| `confidence` | real | 0–1 for `camera`, null for `manual` |
| `performed_at` | timestamptz | from the phone |
| `created_at` | timestamptz | arrival time |
| `voided_at`, `voided_reason` | | both set or both null |

- `uq_rep_events_workout_client_event (workout_id, client_event_id)`: insert with
  `ON CONFLICT DO NOTHING` so a retried rep is a silent no-op.
- Index `ix_rep_events_workout_performed (workout_id, performed_at)`.
- No column stores video, images or landmarks.

## Triggers and functions

| Trigger | When | Rule |
|---|---|---|
| `trg_on_auth_user_created` | after insert on `auth.users` | create the `users` row |
| `trg_check_workout_insert` | before insert on `workouts` | must start in `setup` |
| `trg_check_workout_update` | before update on `workouts` | status transitions, server-set start/end times, immutable columns, `total_reps` read-only |
| `trg_check_rep_order` | before insert on `rep_events` | workout live; inside the time cap; arrived ≤ 60 s after the cap; not older than the last rep; right movement for `total_reps % 30` |
| `trg_check_rep_void` | before update on `rep_events` | reps are append-only, only voiding allowed (see below) |
| `trg_prevent_rep_delete` | before delete on `rep_events` | no deletes (account-deletion cascades still work) |
| `trg_sync_total_reps` | after insert / void on `rep_events` | `total_reps` = count of non-voided reps |

Voiding:

- `manual_undo`: only while `in_progress`, and only the latest non-voided rep.
- `review`: only once `completed`; the remaining reps must still follow the Cindy order
  (checked by `cindy_check_rep_sequence`). In practice this means removing reps from the end.

Reps can be logged while `in_progress`, or after `completed` if they're still inside the
60 s grace (reps queued offline). Reps cannot be added after that (not even when checking reps after the workout).

Helper: `cindy_expected_movement(reps_done)` must match `ROUND` in `src/lib/cindy.ts`.

### Error codes

The triggers raise these SQLSTATEs; `handleApiError` maps them to HTTP errors.

| Code | Meaning | Suggested HTTP |
|---|---|---|
| `CT001` | rep out of order | 409 |
| `CT002` | outside the time cap / grace | 409 |
| `CT003` | workout not live | 409 |
| `CT004` | rep change not allowed | 409 |
| `CT005` | `total_reps` is read-only | 500 (app bug) |
| `CT006` | invalid workout change | 409 |
| `23505` | one open workout per user | 409 |
| `23514` | check constraint | 400 |

## RLS

| Table | Policies (`authenticated` only) |
|---|---|
| `users` | select / update own row (`id = auth.uid()`) |
| `workouts` | select / insert / update own (`user_id = auth.uid()`) |
| `rep_events` | select / insert / update where the workout is the user's |

No delete policies. `anon` has no access.

## API endpoints

To be documented in Phase 3 (see `docs/deployment-plan.md`).
