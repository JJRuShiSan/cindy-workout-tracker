# CindyTracker

CindyTracker counts your "Cindy" workout for you. Point a camera at yourself, press Start, and do the work. The app watches each pull-up, push-up and squat, counts the reps that meet the standard, and gives you your score as rounds + reps.

## What is Cindy?

Cindy is a 20-minute **AMRAP** (as many rounds as possible). One round is:

| Order | Movement | Reps |
|---|---|---|
| 1 | Pull-ups | 5 |
| 2 | Push-ups | 10 |
| 3 | Air squats | 15 |

One round is **30 reps**. You repeat rounds until the 20 minutes run out. The score is **completed rounds + extra reps**, for example `14 rounds + 12 reps` (written `14+12`). Extra reps are always between 0 and 29.

## What is CindyTracker?

CindyTracker counts for you so you can focus on moving. You prop your phone (or a laptop with a webcam) where it can see your whole body. The app checks that you're fully in frame, then starts a 20:00 countdown. A pose-detection model runs **in the browser, on your device**. It tracks your joints, recognises each full-range rep of the current movement, and counts it. After 5 pull-ups it moves on to push-ups, after 10 push-ups to squats, and after 15 squats to the next round. When time runs out, the count stops on its own, partial set included. You can check and correct the count, then the app saves your score and compares it with your past attempts.

## Core Principles

**Hands-free first.** During the workout you never have to touch the phone. Everything on the live screen is readable from 2–3 metres away, and the app gives sound cues (rep beep, "push-ups!", "1 minute").

**Video never leaves the device.** Camera frames are processed in the browser and thrown away. Only rep events (movement, time, confidence) are sent to the server. No video or images are uploaded or stored.

**Reps are events, not edits.** Every counted rep is logged as a `rep_events` row (one rep = one row). Undo and corrections don't delete anything: they void the row. The record stays intact, and a trigger keeps `workouts.total_reps` in sync.

**The score is derived, never stored twice.** `total_reps` is the single source of truth. Rounds = `total_reps / 30` and extra reps = `total_reps % 30`. The app never stores rounds and reps as separate editable fields.

**The movement order is fixed and derived.** The next movement comes from `total_reps % 30`: 0–4 means pull-ups, 5–14 push-ups, 15–29 squats. The counter only looks for that one movement at a time, and the database rejects a rep logged out of order.

**Only full-range reps count.** A rep counts only when it completes the movement standard (see Rep Detection). A half rep plays a "no rep" cue and is not counted.

**The camera is primary, the tap is the fallback.** If the camera misses a rep or loses you, the athlete (or a partner) can add or remove a rep by hand. Every rep records its `source` (`camera` | `manual`), so you can always tell which reps the camera counted.

**The server owns the clock.** `workouts.started_at` plus `time_cap_seconds` (1200) decides when the workout ends. The client only *displays* a countdown computed from `started_at`.

## Who Should Use CindyTracker

**Solo athletes.** Anyone doing Cindy at home or in a garage gym with no judge and no partner to count.

**Benchmark trackers.** People who repeat Cindy every few weeks and want an honest, consistent count to compare against.

## Key Features

**Camera setup check.** Before the clock starts, a framing screen shows a skeleton overlay. It goes green once your full body is in view. For the pull-up check, you hang from the bar, so the bar and your hands must be in view too.

**Automatic rep counting.** Pose detection runs on every frame. Each movement has a small state machine that turns joint angles into counted reps.

**No-rep feedback.** A rep that doesn't reach full range (chin not over the bar, chest not low enough, hips not below the knees) triggers a "no rep" cue and isn't counted.

**Auto-advance.** The screen and the counter switch movement as soon as a set is complete.

**Live countdown.** A 20:00 countdown with warning tones at 1:00 and in the last 10 seconds. Counting stops at the time cap.

**Manual correction.** Big `+1` and `−1` buttons as a backup during the workout. Afterwards, the summary shows the score and how it was counted (checking reps one by one comes later).

**Scaling.** Each attempt is marked `rx` or `scaled`, with an optional note (for example "ring rows instead of pull-ups"). PRs are tracked separately for `rx` and `scaled`.

**History and PRs.** Every attempt and every rep event is stored, with your best score highlighted. The detail view shows per-round splits and how many reps were counted by the camera versus by hand.

## Rep Detection

Detection is **on-device** with MediaPipe Pose Landmarker (33 body landmarks per frame). All of the logic lives in `src/lib/pose/` as pure functions: landmarks in, rep events out. It has no React, no I/O and no network access.

Each movement is a two-state machine (`up` ⇄ `down`). A rep is counted only on the full cycle, and only when the landmarks it needs are visible with enough confidence.

| Movement | Recommended camera view | "Bottom" reached when | Rep counted when it returns to |
|---|---|---|---|
| Pull-up | Front or side, bar in frame | Elbows extended (elbow angle > 150°) | Chin (nose landmark) above wrist height |
| Push-up | Side, at floor level | Elbow angle < 90°, body straight (shoulder–hip–ankle > 160°) | Elbows locked out (elbow angle > 155°) |
| Air squat | Side | Hip crease below the top of the knee | Hips and knees extended (hip angle > 165°) |

- The thresholds live in one config (`src/lib/pose/movements.ts`). Never hard-code them in components.
- Smoothing: landmarks go through a short moving average, and a state change must hold for a short time (60 ms, timed from the frames, so it works the same at 12 and 30 fps). This stops jitter from counting double reps.
- Each rep event carries a `confidence` value (the lowest landmark visibility during the rep). Reps with low confidence will be flagged when checking reps one by one comes (later).
- Detection is tested with **replay fixtures**: recorded landmark sequences stored as JSON in `src/lib/pose/__fixtures__/`, each with a known rep count. These tests never need a camera or video.

> Camera placement matters more than anything else. In v1 you place the camera once, side-on, about 2–3 m away, upright, so that the pull-up bar *and* the floor space are both in frame. If one position can't cover both, the setup screen tells you so.

## Stack

| Layer | Tool |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Language | TypeScript — strict mode |
| Database | Supabase (PostgreSQL) + Supabase Auth |
| Auth | `@supabase/ssr` |
| Pose detection | `@mediapipe/tasks-vision` (Pose Landmarker, WASM/GPU, in the browser) |
| Camera | `getUserMedia` + Screen Wake Lock API |
| Audio cues | Web Audio API (tones only, nothing spoken) |
| Email | Resend + React Email — transactional (welcome) |
| ORM | Drizzle ORM |
| Migrations | `node-pg-migrate` (JS builder API) |
| Validation | Zod |
| HTTP envelope | `src/lib/api/` + `src/types/api.ts` |
| Server state | TanStack Query (`src/hooks`) |
| UI-only state | Zustand (`src/stores`) |
| Styling | Tailwind CSS |
| UI primitives | Radix UI |
| Testing | Vitest (pose replay fixtures + Cindy math) |

> The pose model file is served from `public/models/` (self-hosted, not from a CDN), so the app keeps working on gym Wi-Fi once it has loaded. Supabase Realtime is not used in v1.

## Project Structure

The layout reads **frontend in `app/`, infra in `lib/`, persistence in `db/`**. Drizzle is not under `lib/`: it has its own top-level tree. Zod schemas live in `validators/`, never inside services or routes.

```
cindy-tracker/
├── public/
│   └── models/
│       └── pose_landmarker.task            MediaPipe model (self-hosted)
├── src/
│   ├── app/
│   │   ├── page.tsx                        Landing (what Cindy is + Start CTA)
│   │   ├── (auth)/                         Login, signup — route group (URLs: /login, /signup)
│   │   │   ├── login/
│   │   │   ├── signup/                     incl. signup/confirm (check-your-email screen)
│   │   │   └── actions.ts                  "use server" — Supabase auth SDK direct (the only exception)
│   │   ├── (protected)/                    Auth-guarded — middleware redirects guests
│   │   │   ├── start/                      Start + camera setup: level, note, framing check, get-ready countdown (full screen, tabs in the navbar)
│   │   │   └── (app)/                      Pages with the top navbar (AppShell layout)
│   │   │       ├── dashboard/              Board of tiles: Start / open workout, last workout, best scores, history
│   │   │       ├── history/                All attempts: level filter, progress chart, by month, best marked
│   │   │       └── account/                Name, Sound switch, privacy note, sign out (asks first)
│   │   ├── workouts/[workoutId]/
│   │   │   ├── layout.tsx                  Passthrough — no data fetch
│   │   │   ├── (live)/                     Full-screen, no navbar
│   │   │   │   ├── setup/                  Redirects to /start (camera setup lives there)
│   │   │   │   └── live/                   Camera feed + skeleton, countdown, current movement, rep count
│   │   │   └── (session)/                  Pages with the top navbar
│   │   │       ├── layout.tsx              AppShell (top navbar)
│   │   │       └── summary/                "Check your reps": score, best-score comparison, round times, camera vs hand
│   │   └── api/                            All HTTP endpoints — thin: auth + Zod + delegate
│   │       ├── auth/                       callback (PKCE) + confirm (email token-hash verify)
│   │       ├── workouts/                   GET list · POST create workout
│   │       │   ├── stats/                  GET PRs + trend
│   │       │   └── [workoutId]/            GET detail · PATCH start / finish / abandon
│   │       │       └── reps/               POST log rep(s) · PATCH void rep
│   │       └── users/
│   │           └── me/
│   ├── components/                         Shared UI (CameraView, SkeletonOverlay, Countdown, ScoreBadge); live/, start/, summary/, history/ and account/ hold each screen's parts; site-footer is the dark footer
│   ├── hooks/                              Client-side hooks (use-*.ts)
│   │                                         TanStack Query: use-workout, use-log-rep, use-workout-stats
│   │                                         Device: use-camera, use-pose-landmarker, use-rep-counter, use-countdown, use-wake-lock
│   ├── stores/                             Zustand stores — UI-only state ONLY (never API data), e.g. live-workout.store.ts
│   ├── lib/                                Helpers + clients + infra config ONLY
│   │   ├── api/                            HTTP envelope (client.ts · response.ts)
│   │   ├── env.ts                          Zod-validated env vars (server only, lazy)
│   │   ├── query/                          QueryClient setup
│   │   ├── supabase/                       Browser, server, and middleware clients
│   │   ├── cindy.ts                        Pure Cindy math: ROUND, nextMovement(), toScore(), roundSplits()
│   │   ├── pose/                           Pure rep detection (no React, no I/O)
│   │   │   ├── geometry.ts                 Joint angles, smoothing, visibility checks
│   │   │   ├── movements.ts                Per-movement thresholds + required landmarks
│   │   │   ├── rep-counter.ts              up/down state machine → RepDetected | NoRep events
│   │   │   ├── framing.ts                  "Is the full body (and bar) in frame?" check
│   │   │   └── __fixtures__/               Recorded landmark sequences for replay tests
│   │   ├── audio.ts                        Tones for reps, sets, rounds and the clock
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
│   │       ├── rep-events.ts
│   │       └── relations.ts                ALL relations() declarations
│   └── middleware → src/lib/supabase/proxy.ts  (see Auth Model)
├── db/
│   └── migrations/                         node-pg-migrate JS files (NOT under src/)
├── docs/                                   Product brief, schema reference, rep standards, design notes
├── tools/
│   └── run-pg-migrate.mjs                  Migration runner (loads DIRECT_URL)
├── tailwind.config.ts
├── next.config.ts
└── proxy.ts                                Next.js 15 instrumentation proxy (not auth)
```

## Data Flow

App data goes one direction only — never skip a layer.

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

Camera data goes through a separate pipeline that stays on the device:

```
use-camera (getUserMedia → <video>)
  ▼
use-pose-landmarker (MediaPipe, every frame) → landmarks
  ▼
use-rep-counter → src/lib/pose/rep-counter.ts (pure) → RepDetected / NoRep
  ▼
use-log-rep (TanStack mutation) → api wrapper → POST /api/workouts/[id]/reps
```

**Strict layer rules — no exceptions for app data:**

- **Client components NEVER import from `src/services`, `src/db`, or `src/lib/supabase/{client,proxy}`.** They reach the backend only through `src/hooks` → the api wrapper.
- **Server Components NEVER import from `src/services` or `src/db`.** They reach the backend only through `fetch('/api/...')` parsed as the `ApiResponse<T>` envelope. There is no Server-Component shortcut.
- **Route handlers stay thin:** authenticate (`createClient()` from `src/lib/supabase/server` + `auth.getUser()`), validate with Zod (`safeParse` — never `parse`), delegate to a service, respond with `apiSuccess` / `apiError` / `handleApiError` from `src/lib/api/response.ts`. No business logic, no DB queries, no direct Drizzle.
- **Services own ALL business logic and DB access.** They never touch `Request` / `Response` / `cookies`. They take plain typed inputs (including the authenticated `userId`) and scope every query to that user. Validation does not live here — services trust their inputs.
- **Auth exception:** `src/app/(auth)/actions.ts` calls the Supabase SDK directly to manage auth cookies. It is the only place outside `lib/supabase/` allowed to do so. **App data never uses the Supabase SDK directly.**
- **Cindy math lives in `src/lib/cindy.ts` only, rep detection in `src/lib/pose/` only.** Both are pure and tested with no browser. Never hard-code `30`, `5`, `10`, `15` or angle thresholds anywhere else.
- **Camera frames and landmarks never go through the api wrapper.** Only `RepDetected` events (and manual corrections) are sent to the server.

**State boundaries:**

- API data → TanStack Query (`src/hooks`). Reps are logged with optimistic updates. Each rep carries a client-generated `client_event_id`, so a retry after a dropped connection never counts the same rep twice. Never mirror API data into `useState` or Zustand.
- UI-only state → Zustand (`src/stores`): camera on/off, sound on/off, framing status, the last "no rep" reason. Never API payloads.
- Per-frame state (landmarks, the counter state machine) lives in refs inside the device hooks, not in React state, so it never triggers 30 re-renders a second.
- The countdown is **derived** (`started_at + time_cap_seconds − now`) in `use-countdown`. It is never stored and never counted down in state.
- Auth context for the current session → `useSessionUser` hook (TanStack Query, `staleTime: Infinity`).

## Schema Highlights

These invariants are enforced in the database and must be respected by application code:

- **`workouts.total_reps` is trigger-maintained.** Never write it from app code. Only `rep_events` inserts and voids change it (`trg_sync_total_reps`).
- **Score is derived.** `rounds = total_reps / 30`, `extra_reps = total_reps % 30`. Display as `rounds+reps`. Compare attempts by `total_reps`.
- **One rep = one row.** A `rep_events` row has a `movement` (`pull_up` | `push_up` | `squat`), a `source` (`camera` | `manual`), a `confidence` (null for manual reps) and a `performed_at` time.
- **Movement order is enforced.** `trg_check_rep_order` rejects a rep whose `movement` is not the one `total_reps % 30` expects.
- **Reps are idempotent.** `client_event_id` is unique per workout, so inserting the same rep twice does nothing.
- **Corrections void, never delete.** Voiding sets `voided_at` and `voided_reason` (`manual_undo` | `review`). Voided rows are excluded from `total_reps`. Voiding is allowed only on the latest non-voided rep while the workout is live. After the workout (`review`), any rep can be voided, and the order is re-checked.
- **The time cap is enforced on write.** A rep is rejected if `performed_at > started_at + time_cap_seconds`. It is also rejected if it arrives at the server more than 60 s after the cap (a grace period for flaky gym Wi-Fi).
- **One open workout per user.** `uq_workouts_one_in_progress_per_user`: a user has at most one `in_progress` workout. Status goes `setup` → `in_progress` → `completed` | `abandoned`.
- **No media columns.** No table stores video, images or landmarks. This is on purpose.
- **`users.id` mirrors `auth.users.id`.** The row is created by trigger, not by the app.
- **RLS:** a user can only read and write their own `workouts` and `rep_events`.

### Tables (v1)

| Table | Key columns |
|---|---|
| `users` | `id` (= auth id), `display_name`, `welcome_sent_at` |
| `workouts` | `id`, `user_id`, `status`, `scaling` (`rx` \| `scaled`), `notes`, `time_cap_seconds` (default 1200), `started_at`, `ended_at`, `total_reps` (trigger) |
| `rep_events` | `id`, `workout_id`, `client_event_id`, `movement`, `source`, `confidence`, `performed_at`, `created_at`, `voided_at`, `voided_reason` |

## Setup

1. Install dependencies
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your Supabase credentials (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `DIRECT_URL`). Add your Resend credentials (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`) only if you need transactional email. Database routes still work without them.

3. Download the pose model into `public/models/`
   ```bash
   npm run pose:model
   ```

4. Apply the database migrations
   ```bash
   npm run db:migrate
   ```

5. Start the dev server
   ```bash
   npm run dev
   ```

App runs at [localhost:3000](http://localhost:3000).

> Browsers only allow camera access on **HTTPS or `localhost`**. To test on your phone over your LAN, run `npm run dev:https`, or use a tunnel, and open the `https://` URL.

**Testing on a phone (same Wi-Fi):**
1. `npm run dev:https`, then find the computer's address (`ipconfig` on Windows, e.g. `192.168.68.109`).
2. On the phone open `https://<that address>:3000`. The certificate is self-signed, so the browser warns once: choose *Advanced → Proceed* (Chrome) or *Show details → visit this website* (Safari).
3. `allowedDevOrigins` in `next.config.ts` already allows `192.168.x.x`. On another network (e.g. a phone hotspot: `10.x.x.x` or `172.16–31.x.x`), add its range there.
4. Signing in works as is. To sign up from the phone (the confirmation link), add `https://<that address>:3000/**` to Supabase → Authentication → URL Configuration → Redirect URLs, and leave `NEXT_PUBLIC_SITE_URL` unset.
5. If the phone can't connect at all, allow Node.js through Windows Firewall on private networks.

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
| `npm run dev:https` | Dev server with a self-signed certificate (camera on phones over LAN) |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting |
| `npm run test` | Vitest: Cindy math + pose replay fixtures |
| `npm run pose:model` | Download the MediaPipe Pose Landmarker model into `public/models/` |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:migrate:down` | Roll back the last migration |
| `npm run db:migrate:create -- <desc>` | Scaffold a new migration file |

## Auth Model

| Role | Account | Access |
|---|---|---|
| Athlete | Required | Start, record, review and finish their own workouts |
| Guest | None | Landing page only |

- New users confirm their email before their first sign-in. Signup lands on a check-your-email screen (`/signup/confirm`). The confirmation link is verified by `/api/auth/confirm` (token-hash) or `/api/auth/callback` (PKCE). Both then send a one-time welcome email via Resend (`src/services/email.service.ts`), gated by `users.welcome_sent_at` so it is sent exactly once.
- `src/lib/supabase/proxy.ts` is the auth enforcement layer. It refreshes the session on every request and redirects unauthenticated users away from `/start`, `/dashboard`, `/history`, `/account` and `/workouts/*`.
- `(protected)/layout.tsx` is a pure passthrough — do not add auth checks here.
- In API routes, authenticate with `createClient()` from `src/lib/supabase/server` + `auth.getUser()`. Pass the resolved `userId` to the service. The service scopes every query to that `userId`.
- RLS enforces authorization at the DB level as a second line. Do not re-implement access checks in services, but do pass `userId` in so the service can scope its queries.
- Camera permission is a browser permission, not an app permission. Ask for it only on the `setup` screen, with a plain explanation that video stays on the device.

## UI Priorities

This is a **mobile-first web app**, running on a phone propped up 2–3 metres away while you work out.

- Always design for mobile first. Tailwind: start with base (mobile) styles, add `md:` / `lg:` breakpoints only for desktop enhancement.
- The live screen works in **portrait**, laid out like the start screen: the time left and score on top, the camera with a skeleton overlay in the middle, and the current movement with a huge rep count and big −1 / +1 buttons at the bottom. Sounds are short tones only.
- Readable from 3 m: the rep count and timer use the largest type on the screen. Colour flashes show what happened (green = rep, red = no rep).
- Sound cues carry the important information, because you won't be looking at the screen during a push-up.
- Keep the screen awake during setup and the live workout (Screen Wake Lock API).
- The manual `+1` / `−1` buttons are large but sit at the screen edges, away from where a body moves past.
- The top navbar is the primary navigation outside the setup and live screens: logo on the left, a Menu button on the right. It hides when scrolling down and comes back when scrolling up. No bottom nav, no sidebars.
- Use everyday words on screen, not gym jargon: **Standard** (Rx) and **Modified** (Scaled), "best score" (PR), "as many rounds as you can" (AMRAP). The API and database keep `rx` / `scaled`.
- Avoid hover-only interactions — use tap/press states.
- Desktop layout is a nice-to-have, not a requirement (though a laptop webcam is a supported camera).

## Roadmap (not in v1)

- Two-camera setup (one on the bar, one on the floor).
- Other benchmark AMRAPs (Mary, etc.) by turning the fixed round into a `workout_templates` table.
- Rep-quality stats (depth, tempo) from summary numbers only, still with no video stored.
- Realtime coach or partner view.

## Authoritative Source

For full project rules (data flow, schema invariants, migration rules, what-not-to-do), see [CLAUDE.md](./CLAUDE.md). It is the single source of truth. The README points to it for anything that could drift.

## References

- Authoritative project rules: [CLAUDE.md](./CLAUDE.md)
- Agent entry point: [AGENTS.md](./AGENTS.md) (defers to CLAUDE.md)
- Product brief: [`docs/cindy-product-brief.md`](./docs/cindy-product-brief.md)
- Schema reference: [`docs/cindy-schema.md`](./docs/cindy-schema.md)
- Rep standards and detection thresholds: [`docs/cindy-rep-standards.md`](./docs/cindy-rep-standards.md)
- MediaPipe Pose Landmarker: <https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker>
