# CindyTracker — Project Rules

This file is the single source of truth for how this codebase is built. The README summarises it; when they disagree, this file wins.

## What the app does

Tracks the "Cindy" benchmark: a 20-minute AMRAP of 5 pull-ups, 10 push-ups, 15 air squats (30 reps per round). One tap logs one finished set. Score = completed rounds + extra reps (`14+12`).

## Stack

Next.js 15 (App Router) · React 19 · TypeScript (strict, `noUncheckedIndexedAccess`) · Supabase Postgres + Auth via `@supabase/ssr` · Drizzle ORM (postgres.js) · node-pg-migrate · Zod 4 · TanStack Query 5 · Zustand 5 · Tailwind CSS 3 · Radix UI · Resend + react-email.

## Data flow (one direction, never skip a layer)

```
page / client component
  → hook (src/hooks/use-*.ts, TanStack Query)
  → api wrapper (src/lib/api/client.ts)          ApiResponse<T> envelope
  → route handler (src/app/api/**/route.ts)       auth + Zod + delegate
  → service (src/services/*.service.ts)           business logic + DB
  → db (src/db, Drizzle)
```

- Client components never import `src/services`, `src/db`, or `src/lib/supabase/{client,proxy}` for app data. ESLint enforces the services/db part.
- Server Components never import `src/services` or `src/db`. They reach data via `fetch('/api/...')` only. In practice pages are thin server shells rendering client views that use hooks.
- Route handlers: `requireUser()` (`src/lib/api/auth.ts`, wraps `createClient()` + `auth.getUser()`), Zod `safeParse` (never `parse`), call one service, respond with `apiSuccess` / `apiValidationError` / `handleApiError`. No business logic, no Drizzle.
- Services: all business logic and DB access. Take plain typed inputs including `userId`; scope every query to that user. Never touch `Request`, `Response` or cookies. Never validate — inputs are trusted. Throw `AppError` (`src/lib/api/errors.ts`) for expected failures.
- Auth exception: `src/app/(auth)/actions.ts` calls the Supabase SDK directly (auth cookies). Nothing else outside `src/lib/supabase/` does. App data never uses the Supabase SDK.
- Cindy math lives only in `src/lib/cindy.ts` (`ROUND`, `ROUND_REPS`, `TIME_CAP_SECONDS`, `nextMovement`, `toScore`, `formatScore`, `roundSplits`, …). Never hard-code 30, 5, 10, 15, 1200 elsewhere in app code. The SQL triggers mirror these numbers; change both together in a new migration.
- Zod schemas live in `src/validators/*.validator.ts` only.

## State

- API data → TanStack Query. Optimistic update on tap, then reconcile with the server response. Never mirror API data into `useState` or Zustand.
- UI-only state → Zustand (`src/stores`): wake lock, sound, haptics, confirm dialogs.
- The countdown is derived (`started_at + time_cap_seconds − now`, corrected by `serverNow` skew) in `use-countdown`. Never stored, never decremented in state.
- Set logging and undo share one mutation scope per workout, so taps reach the server in order.

## Schema invariants (enforced in the DB)

- `workouts.total_reps` is maintained by `trg_sync_total_reps`. Never write it from app code.
- Score is derived from `total_reps`: rounds = `/ 30`, extra = `% 30`. Compare attempts by `total_reps`.
- One `set_events` row per set. Full sets have `reps` = set size. Only the final event may be partial (`is_partial`, `0 < reps < set size`), logged by finish.
- `trg_check_set_order` rejects: wrong movement for `total_reps % 30`, wrong rep count, events after a partial, events on non-`in_progress` workouts, full sets after `started_at + time_cap_seconds + 15s`.
- Undo voids (`voided_at`), never deletes. `trg_guard_set_event_update` makes rows immutable apart from voiding once, and only while the workout is in progress.
- `uq_workouts_one_in_progress_per_user`: at most one `in_progress` workout per user. Status: `in_progress` → `completed` | `abandoned`. `ended_at` is set iff status is not `in_progress`.
- `users.id` = `auth.users.id`; rows are created by `on_auth_user_created`, never by the app.
- RLS on all three tables: users see only their own rows. The app's Drizzle connection bypasses RLS, so services must still scope by `userId`.

## Migrations

- JS files in `db/migrations/` (CommonJS, `exports.up` / `exports.down`), applied by `tools/run-pg-migrate.mjs` against `DIRECT_URL`.
- Never edit an applied migration; add a new one (`npm run db:migrate:create -- <desc>`).
- Keep `src/db/schema/*.ts` in sync by hand. Triggers, functions and RLS go in `pgm.sql()`.
- Drizzle Kit is not used.

## Auth

- `src/middleware.ts` → `updateSession()` in `src/lib/supabase/proxy.ts`: refreshes the session and redirects guests away from `/start`, `/dashboard`, `/history`, `/account`, `/workouts/*`.
- `(protected)/layout.tsx` adds page chrome only. No auth checks, no data fetching.
- Signup → `/signup/confirm`. Email links land on `/api/auth/callback` (PKCE) or `/api/auth/confirm` (token hash); both send the welcome email once via `sendWelcomeEmailOnce`, gated by `users.welcome_sent_at`.

## UI

Mobile first; the live screen is used mid-workout from two metres away.

- The tap target is ≥ 60% of the viewport. Undo is small and far from it.
- Huge high-contrast type for the clock and next movement.
- Screen Wake Lock during a live workout; optional sound and haptics.
- Bottom nav outside the live screen. No hover-only interactions.

## Don'ts

- Don't store rounds/extra reps or "current movement" anywhere.
- Don't count the timer down in state or trust the client clock for the cap.
- Don't delete `set_events` rows.
- Don't call services or Drizzle from pages or components.
- Don't use `schema.parse()` in route handlers; use `safeParse`.
- Don't add Supabase Realtime until there's a multi-viewer feature.
