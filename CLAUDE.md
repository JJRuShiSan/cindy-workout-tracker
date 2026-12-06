# CindyTracker — Project Rules

Authoritative rules for this codebase. The README describes the product; this file says how code must be written.

> **Status: scaffold.** Files and folders match the README, but most logic is placeholder code (`TODO`, `throw new Error("Not implemented")`, API routes return `501`). Fill in the logic; keep the structure.

## Layers (one direction, never skip one)

page / client component → hook (`src/hooks`) → api wrapper (`src/lib/api/client.ts`) → route handler (`src/app/api/**/route.ts`) → service (`src/services`) → db (`src/db`)

- Client components never import `src/services`, `src/db`, or `src/lib/supabase/{client,proxy}`. ESLint enforces services/db.
- Server Components never import `src/services` or `src/db`.
- Route handlers: authenticate (`createClient()` + `auth.getUser()`), Zod `safeParse` (never `parse`), call one service, respond with `apiSuccess` / `apiError` / `handleApiError`.
- Services own all business logic and DB access, scope every query by `userId`, never touch Request/Response/cookies, and don't validate.
- `src/app/(auth)/actions.ts` is the only place outside `src/lib/supabase` that calls the Supabase SDK.
- Zod schemas live in `src/validators` only.

## Pure modules

- `src/lib/cindy.ts`: round, time cap, score math. Never hard-code 30 / 5 / 10 / 15 / 1200 elsewhere.
- `src/lib/pose/`: rep detection (landmarks in, events out). No React, no I/O. Thresholds only in `movements.ts`.
- Both are tested with Vitest, no browser needed. Pose tests use replay fixtures in `src/lib/pose/__fixtures__/`.

## Camera and privacy

- Video frames and landmarks never leave the device and never go through the api wrapper. Only rep events are sent.
- No table stores video, images or landmarks.
- Ask for camera permission only on the start screen (`/start`, which includes camera setup) and the live screen it leads to.

## State

- API data → TanStack Query. Reps are logged optimistically with a client-generated `client_event_id`.
- UI-only state → Zustand (`src/stores`).
- Per-frame data (landmarks, counter state) → refs inside device hooks, never React state.
- The countdown is derived from `started_at + time_cap_seconds − now`; never stored.

## Schema invariants (enforce in migrations)

See the README "Schema Highlights". Key ones: `total_reps` is trigger-maintained; rep order enforced by `trg_check_rep_order`; `client_event_id` unique per workout; corrections void, never delete; time cap enforced on write (60 s arrival grace); one open workout per user; RLS on all tables.

## Migrations

`db/migrations/*.js` via `node-pg-migrate` against `DIRECT_URL`. Never edit an applied migration. Keep `src/db/schema` in sync by hand. No Drizzle Kit.

## UI

Mobile first, portrait (start and live screens ask to turn the phone upright), readable from 3 m. Sounds are tones only, never speech. Main font: **Figtree** (`next/font/google` in `src/app/layout.tsx`, Tailwind `font-sans`), weights chosen per element. Top navbar (hides on scroll down, menu on the right) outside the setup and live screens; no bottom nav. Screens use everyday words, never gym jargon: `LEVEL_LABEL` in `src/lib/workout-labels.ts` (Rx → Standard, Scaled → Modified, PR → best score). No hover-only interactions.
