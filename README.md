# CindyTracker

CindyTracker is a simple tracker for the "Cindy" workout. Start the 20-minute clock, tap once each time you finish a movement, and get your score as rounds + reps.

## What is Cindy?

Cindy is a 20-minute **AMRAP** (as many rounds as possible). One round is:

| Order | Movement | Reps |
|---|---|---|
| 1 | Pull-ups | 5 |
| 2 | Push-ups | 10 |
| 3 | Air squats | 15 |

One round is **30 reps**. You repeat rounds until the 20 minutes run out. The score is **completed rounds + extra reps**, for example `14 rounds + 12 reps` (written `14+12`). Extra reps are always between 0 and 29.

## What is CindyTracker?

CindyTracker takes the counting off your mind while you work out. You press Start and a 20:00 countdown begins. Each time you finish a set (5 pull-ups, 10 push-ups or 15 squats), you tap the big button. The app always shows the next movement, the current round and the time left. When time runs out, you enter any partial reps for the set you were in the middle of. Then the app saves your score and compares it with your past attempts.

## Core Principles

**Mid-workout first.** You are out of breath, sweaty, and holding your phone at arm's length. Every action during a workout is one big tap. Nothing needs precision or reading.

**Reps are events, not edits.** Every finished set is logged as a `set_events` row (one tap = one set). Undo doesn't delete anything: it voids the row. The record stays intact, and a trigger keeps `workouts.total_reps` in sync.

**The score is derived, never stored twice.** `total_reps` is the single source of truth. Rounds = `total_reps / 30` and extra reps = `total_reps % 30`. The app never stores rounds and reps as separate editable fields.

**The movement order is fixed and derived.** The next movement comes from `total_reps % 30`: 0–4 means pull-ups, 5–14 push-ups, 15–29 squats. Nothing stores "current movement", and the database rejects a set logged out of order.

**The server owns the clock.** `workouts.started_at` plus `time_cap_seconds` (1200) decides when the workout ends. The client only *displays* a countdown computed from `started_at`. Refreshing the page or locking the phone never resets the timer.

## Who Should Use CindyTracker

**Solo athletes.** Anyone doing Cindy at home or in a garage gym who wants an accurate count without a whiteboard.

**Benchmark trackers.** People who repeat Cindy every few weeks and want to see their progress over time.

## Key Features

**One-tap set logging.** A full-screen button shows the next movement ("5 PULL-UPS"). Tap it when the set is done.

**Live countdown.** A 20:00 countdown with clear warnings at 1:00 and 0:10. When the time cap is reached, the workout ends on its own.

**Partial reps at the cap.** When time runs out mid-set, you enter how many reps of that movement you finished (for example 7 of 15 squats). This is logged as one final, partial `set_events` row.

**Undo.** Undo voids the last set without losing the record.

**Scaling.** Each attempt is marked `rx` or `scaled`, with an optional note (for example "ring rows instead of pull-ups"). PRs are tracked separately for `rx` and `scaled`.

**History and PRs.** Every attempt and every set event is stored, with your best score highlighted. The detail view shows a per-round split: how long each round took.

## Stack

| Layer | Tool |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Language | TypeScript — strict mode |
| Database | Supabase (PostgreSQL) + Supabase Auth |
| Auth | `@supabase/ssr` |
| Email | Resend + React Email — transactional (welcome) |
| ORM | Drizzle ORM |
| Migrations | `node-pg-migrate` (JS builder API) |
| Validation | Zod |
| HTTP envelope | `src/lib/api/` + `src/types/api.ts` |
| Server state | TanStack Query (`src/hooks`) |
| UI-only state | Zustand (`src/stores`) |
| Styling | Tailwind CSS |
| UI primitives | Radix UI |

> Supabase Realtime is not used yet. One person on one phone does not need it. Add it later if you build a coach view or a group leaderboard.

## Project Structure

The layout reads **frontend in `app/`, infra in `lib/`, persistence in `db/`**. Drizzle is not under `lib/`: it has its own top-level tree. Zod schemas live in `validators/`, never inside services or routes.

```
cindy-tracker/
├── src/
│   ├── app/
│   │   ├── page.tsx                        Landing (what Cindy is + Start CTA)
│   │   ├── (auth)/                         Login, signup — route group (URLs: /login, /signup)
│   │   │   ├── login/
│   │   │   ├── signup/                     incl. signup/confirm (check-your-email screen)
│   │   │   └── actions.ts                  "use server" — Supabase auth SDK direct (the only exception)
│   │   ├── (protected)/                    Auth-guarded — middleware redirects guests
│   │   │   ├── start/                      Pick Rx/Scaled, add a note, start the clock
│   │   │   ├── dashboard/                  PRs, last attempt, "Start Cindy" button
│   │   │   ├── history/                    All attempts for the signed-in user
│   │   │   └── account/
│   │   ├── workouts/[workoutId]/
│   │   │   ├── layout.tsx                  Passthrough — no data fetch
│   │   │   ├── (live)/                     Full-screen, no bottom nav
│   │   │   │   └── live/                   Countdown + big tap button + undo
│   │   │   └── (session)/                  Pages with bottom nav
│   │   │       ├── layout.tsx              BottomNav wrapper
│   │   │       ├── finish/                 Enter partial reps at the time cap
│   │   │       └── summary/                Score, round splits, PR comparison
│   │   └── api/                            All HTTP endpoints — thin: auth + Zod + delegate
│   │       ├── auth/                       callback (PKCE) + confirm (email token-hash verify)
│   │       ├── workouts/                   GET list · POST start workout
│   │       │   ├── stats/                  GET PRs + trend
│   │       │   └── [workoutId]/            GET detail · PATCH finish / abandon
│   │       │       └── sets/               POST log set · PATCH undo (void last)
│   │       └── users/
│   │           └── me/
│   ├── components/                         Shared UI components (TapButton, Countdown, ScoreBadge)
│   ├── hooks/                              Client-side hooks — TanStack Query (use-*.ts), e.g. use-workout, use-countdown
│   ├── stores/                             Zustand stores — UI-only state ONLY (never API data), e.g. live-workout.store.ts
│   ├── lib/                                Helpers + clients + infra config ONLY
│   │   ├── api/                            HTTP envelope (client.ts · response.ts)
│   │   ├── env.ts                          Zod-validated env vars (server only, lazy)
│   │   ├── query/                          QueryClient setup
│   │   ├── supabase/                       Browser, server, and middleware clients
│   │   ├── cindy.ts                        Pure Cindy math: ROUND, nextMovement(), toScore(), roundSplits()
│   │   ├── resend/                         Resend client (lazy singleton)
│   │   └── utils.ts                        Pure utility helpers
│   ├── services/                           Business logic + DB access (*.service.ts), e.g. workout.service.ts
│   ├── emails/                             React Email templates (welcome)
│   ├── validators/                         Zod schemas (*.validator.ts) — input source of truth
│   ├── types/
│   │   ├── api.ts                          ApiResponse<T> envelope
│   │   └── db.ts                           Drizzle inferred types
│   ├── db/                                 Drizzle ORM (NOT lib/)
│   │   ├── index.ts                        Drizzle client (postgres.js, pooler-safe, lazy)
│   │   └── schema/
│   │       ├── index.ts                    Barrel: tables, enums, relations
│   │       ├── enums.ts                    pgEnum definitions
│   │       ├── users.ts
│   │       ├── workouts.ts
│   │       ├── set-events.ts
│   │       └── relations.ts                ALL relations() declarations
│   └── middleware → src/lib/supabase/proxy.ts  (see Auth Model)
├── db/
│   └── migrations/                         node-pg-migrate JS files (NOT under src/)
├── docs/                                   Product brief, schema reference, design notes
├── tools/
│   └── run-pg-migrate.mjs                  Migration runner (loads DIRECT_URL)
├── tailwind.config.ts
├── next.config.ts
└── proxy.ts                                Next.js 15 instrumentation proxy (not auth)
```

## Data Flow

One direction only — never skip a layer.

```
page / client component
  │  TanStack Query hook (src/hooks/use-<thing>.ts)
  ▼
api wrapper (src/lib/api/client.ts)        ← single source of HTTP from the browser
  │  ApiResponse<T> envelope
  ▼
route handler (src/app/api/**/route.ts)    ← thin: auth + Zod + delegate
  │                                          responds with apiSuccess / apiError
  ▼
service (src/services/<thing>.service.ts)  ← ALL business logic + DB access
  │
  ▼
db (src/db, Drizzle) / Supabase
```

**Strict layer rules — no exceptions for app data:**

- **Client components NEVER import from `src/services`, `src/db`, or `src/lib/supabase/{client,proxy}`.** They reach the backend only through `src/hooks` → the api wrapper.
- **Server Components NEVER import from `src/services` or `src/db`.** They reach the backend only through `fetch('/api/...')` parsed as the `ApiResponse<T>` envelope. There is no Server-Component shortcut.
- **Route handlers stay thin:** authenticate (`createClient()` from `src/lib/supabase/server` + `auth.getUser()`), validate with Zod (`safeParse` — never `parse`), delegate to a service, respond with `apiSuccess` / `apiError` / `handleApiError` from `src/lib/api/response.ts`. No business logic, no DB queries, no direct Drizzle.
- **Services own ALL business logic and DB access.** They never touch `Request` / `Response` / `cookies`. They take plain typed inputs (including the authenticated `userId`) and scope every query to that user. Validation does not live here — services trust their inputs.
- **Auth exception:** `src/app/(auth)/actions.ts` calls the Supabase SDK directly to manage auth cookies. It is the only place outside `lib/supabase/` allowed to do so. **App data never uses the Supabase SDK directly.**
- **Cindy math lives in `src/lib/cindy.ts` only.** It is pure, with no I/O, and both the client (display) and services (checks) import it. Never hard-code `30`, `5`, `10` or `15` anywhere else.

**State boundaries:**

- API data → TanStack Query (`src/hooks`). Update optimistically on tap, then invalidate. Never mirror it into `useState` or Zustand.
- UI-only state → Zustand (`src/stores`). Screen wake-lock on/off, sound on/off, the "confirm finish" dialog. Never API payloads.
- The countdown is **derived** (`started_at + time_cap_seconds − now`) in `use-countdown`. It is never stored and never counted down in state.
- Auth context for the current session → `useSessionUser` hook (TanStack Query, `staleTime: Infinity`).

## Schema Highlights

These invariants are enforced in the database and must be respected by application code:

- **`workouts.total_reps` is trigger-maintained.** Never write it from app code. Only `set_events` inserts and voids change it (`trg_sync_total_reps`).
- **Score is derived.** `rounds = total_reps / 30`, `extra_reps = total_reps % 30`. Display as `rounds+reps`. Compare attempts by `total_reps`.
- **One tap = one set.** A `set_events` row has `movement` (`pull_up` | `push_up` | `squat`) and `reps`. A full set's `reps` equals the movement's set size (5 / 10 / 15). Only the final event of a workout may be partial (`is_partial = true`, `0 < reps < set size`).
- **Movement order is enforced.** `trg_check_set_order` rejects an event whose `movement` is not the one `total_reps % 30` expects, and rejects any event after a partial one.
- **Undo voids, never deletes.** Undo sets `voided_at` on the latest non-voided event. Voided rows are excluded from `total_reps`.
- **The time cap is enforced on write.** Inserts after `started_at + time_cap_seconds` (plus a 15-second grace period for the final tap) are rejected, except the single partial event logged by `finish`.
- **One open workout per user.** `uq_workouts_one_in_progress_per_user`: a user has at most one `in_progress` workout. Status goes `in_progress` → `completed` | `abandoned`.
- **`users.id` mirrors `auth.users.id`.** The row is created by trigger, not by the app.
- **RLS:** a user can only read and write their own `workouts` and `set_events`.

### Tables (v1)

| Table | Key columns |
|---|---|
| `users` | `id` (= auth id), `display_name`, `welcome_sent_at` |
| `workouts` | `id`, `user_id`, `status`, `scaling` (`rx` \| `scaled`), `notes`, `time_cap_seconds` (default 1200), `started_at`, `ended_at`, `total_reps` (trigger) |
| `set_events` | `id`, `workout_id`, `movement`, `reps`, `is_partial`, `created_at`, `voided_at` |

## Setup

1. Install dependencies
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your Supabase credentials (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `DIRECT_URL`). Add your Resend credentials (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`) only if you need transactional email. Database routes still work without them.

3. Apply the database migrations
   ```bash
   npm run db:migrate
   ```

4. Start the dev server
   ```bash
   npm run dev
   ```

App runs at [localhost:3000](http://localhost:3000).

## Migrations

Drizzle Kit is **not used**. Migrations are JS files in `db/migrations/` (project root — not under `src/`), applied via `node-pg-migrate` against `DIRECT_URL`. `src/db/` is the Drizzle source-of-truth only.

```bash
# Scaffold a new migration
npm run db:migrate:create -- <description>

# Apply pending migrations
npm run db:migrate

# Roll back the last migration
npm run db:migrate:down
```

- Never edit a migration file after it has been applied — write a new one.
- Keep `src/db/schema/<table>.ts` in sync with migration changes manually.
- RLS policies and triggers go in migration files using `pgm.sql()`.
- Runner script: `tools/run-pg-migrate.mjs` — loads `DIRECT_URL` from `.env`.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server on `0.0.0.0:3000` |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:migrate:down` | Roll back the last migration |
| `npm run db:migrate:create -- <desc>` | Scaffold a new migration file |

## Auth Model

| Role | Account | Access |
|---|---|---|
| Athlete | Required | Start, log, finish and review their own workouts |
| Guest | None | Landing page only |

- New users confirm their email before their first sign-in. Signup lands on a check-your-email screen (`/signup/confirm`). The confirmation link is verified by `/api/auth/confirm` (token-hash) or `/api/auth/callback` (PKCE). Both then send a one-time welcome email via Resend (`src/services/email.service.ts`), gated by `users.welcome_sent_at` so it is sent exactly once.
- `src/lib/supabase/proxy.ts` is the auth enforcement layer. It refreshes the session on every request and redirects unauthenticated users away from `/start`, `/dashboard`, `/history`, `/account` and `/workouts/*`.
- `(protected)/layout.tsx` is a pure passthrough — do not add auth checks here.
- In API routes, authenticate with `createClient()` from `src/lib/supabase/server` + `auth.getUser()`. Pass the resolved `userId` to the service. The service scopes every query to that `userId`.
- RLS enforces authorization at the DB level as a second line. Do not re-implement access checks in services, but do pass `userId` in so the service can scope its queries.

## UI Priorities

This is a **mobile-first web app**, used mid-workout on a phone propped on the floor or a bench.

- Always design for mobile first. Tailwind: start with base (mobile) styles, add `md:` / `lg:` breakpoints only for desktop enhancement.
- The live screen is one giant tap target (at least 60% of the viewport). Undo is a small, separate control, far from the main button so it can't be hit by accident.
- Huge, high-contrast type for the timer and the next movement. It should be readable from 2 metres away.
- Keep the screen awake during a live workout (Screen Wake Lock API).
- Optional haptic and sound feedback on each tap and at the time warnings.
- Bottom nav is the primary navigation outside the live screen. Do not replace it with sidebars or top-heavy layouts.
- Avoid hover-only interactions — use tap/press states.
- Desktop layout is a nice-to-have, not a requirement.

## Roadmap (not in v1)

- Other benchmark AMRAPs (Mary, etc.) by turning the fixed round into a `workout_templates` table.
- Realtime coach or partner view.
- Rep-by-rep counting mode.

## Authoritative Source

For full project rules (data flow, schema invariants, migration rules, what-not-to-do), see [CLAUDE.md](./CLAUDE.md). It is the single source of truth. The README points to it for anything that could drift.

## References

- Authoritative project rules: [CLAUDE.md](./CLAUDE.md)
- Agent entry point: [AGENTS.md](./AGENTS.md) (defers to CLAUDE.md)
- Product brief: [`docs/cindy-product-brief.md`](./docs/cindy-product-brief.md)
- Schema reference: [`docs/cindy-schema.md`](./docs/cindy-schema.md)
