# CindyTracker — Plan to v1 Deployment

Step-by-step checklist from today's state to a deployed v1, based on the [README](../README.md).
Work top to bottom: each phase builds on the one before it. Tick items as they're done.

**Legend:** `[x]` done · `[ ]` to do · 🚩 blocks deployment · 💡 nice to have (can ship without)

---

## Where we are now

Built and tested:

- [x] Next.js 16 project, Tailwind, Figtree, brand palette, phone-locked no-scroll layout
- [x] Camera (`use-camera`): front/back switch, permission and error states
- [x] Pose detection on device (`use-pose-landmarker`, MediaPipe, self-hosted via `npm run pose:model`)
- [x] Rep detection for pull-ups, push-ups and squats (`src/lib/pose/`), with no-reps and 49 tests
- [x] Cindy math: `nextMovement`, `toScore`, `formatScore` (`src/lib/cindy.ts`)
- [x] Live screen with countdown, warnings, audio and spoken cues, wake lock, ±1, test modes

Not built yet: database, login, API, saving workouts, and every screen except the live one. Counts live only in the page and reset on refresh.

---

## Phase 1 — Database 🚩

Goal: the schema from README "Schema Highlights" exists in Supabase.

- [x] 1.1 Create a Supabase project (free tier). Copy `.env.example` to `.env` and fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `DIRECT_URL` (session pooler).
- [x] 1.2 Implement `src/lib/env.ts` (Zod-validated, lazy) and `src/db/index.ts` (postgres.js, `prepare: false`).
- [x] 1.3 Implement `tools/run-pg-migrate.mjs` (`up`, `down`, `create`) so `npm run db:migrate` works.
- [x] 1.4 First migration in `db/migrations/`:
  - [x] enums: `workout_status` (`setup`, `in_progress`, `completed`, `abandoned`), `workout_scaling`, `movement`, `rep_source`, `voided_reason`
  - [x] tables: `users`, `workouts`, `rep_events` (no media columns)
  - [x] `uq_workouts_one_in_progress_per_user`, and unique `(workout_id, client_event_id)` so reps are idempotent
  - [x] trigger: create a `users` row when someone signs up (`auth.users`)
  - [x] trigger `trg_sync_total_reps`: keeps `workouts.total_reps` = count of non-voided reps
  - [x] trigger `trg_check_rep_order`: rejects a rep whose movement isn't the one `total_reps % 30` expects
  - [x] time cap on write: reject `performed_at > started_at + time_cap_seconds`, and anything arriving more than 60 s after the cap
  - [x] RLS: users read and write only their own rows
- [x] 1.5 Sync `src/db/schema/*.ts` with the migration (indexes, unique constraint).
- [x] 1.6 Fill in `docs/cindy-schema.md`.

**Done when:** `npm run db:migrate` applies cleanly and the tables, triggers and policies show in the Supabase dashboard.
✅ Applied to the Supabase project, rolled back and re-applied cleanly, and 30 rule checks passed against the real database.

---

## Phase 2 — Login and accounts 🚩

Goal: people can sign up, confirm their email, sign in and out. Protected pages redirect guests.

- [x] 2.1 `src/lib/supabase/proxy.ts`: refresh the session and redirect guests away from `/start`, `/dashboard`, `/history`, `/account`, `/workouts/*`.
- [x] 2.2 `src/validators/auth.validator.ts`: login and signup schemas.
- [x] 2.3 `src/app/(auth)/actions.ts`: `login`, `signup`, `logout`.
- [x] 2.4 Pages: `/login`, `/signup`, `/signup/confirm` (check your email), `/forgot-password`, `/forgot-password/sent`, `/reset-password`. The reset link needs `<site>/api/auth/callback**` in Supabase's Redirect URLs, and like the sign-up link it only works in the browser that asked for it (the `/api/auth/confirm` template works around that once custom SMTP is on).
- [x] 2.5 Routes: `/api/auth/callback` (PKCE) and `/api/auth/confirm` (token hash).
- [ ] 2.6 Supabase dashboard: Site URL and redirect URLs (localhost done; production in Phase 7). The confirm-email template can only be edited once custom SMTP is on: until then the default email works through `/api/auth/callback` (open the link in the same browser). Switch the template to `/api/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard` when SMTP is set up.

**Done when:** a new account can sign up, confirm by email, sign in, reach `/dashboard`, and sign out. A guest opening `/dashboard` lands on `/login`.
✅ Sign-in, sign-out, redirects, link errors and form validation checked end to end against Supabase (18 checks, throwaway user). A real sign-up with a Gmail address was confirmed by email link.

---

## Phase 3 — API and services 🚩

Goal: every endpoint in README "Project Structure → api/" works, following the README data-flow rules.

- [x] 3.1 `src/lib/api/response.ts` (`handleApiError` maps Postgres and trigger errors to 4xx) and `src/lib/api/client.ts` (browser fetch wrapper).
- [x] 3.2 `src/types/api.ts`: DTOs (workout, rep event, stats, user).
- [x] 3.3 Validators: `workout.validator.ts`, `rep-event.validator.ts`, `user.validator.ts`.
- [x] 3.4 Services:
  - [x] `workout.service.ts`: list, create (`setup`), detail, start (`setup` → `in_progress`, sets `started_at`), finish, abandon, stats (PRs for Rx and Scaled, plus trend)
  - [x] `rep-event.service.ts`: log rep(s), idempotent by `client_event_id`; void a rep (`manual_undo` live, `review` afterwards)
  - [x] `user.service.ts`: get and update profile
- [x] 3.5 Routes: `workouts` (GET, POST), `workouts/stats`, `workouts/[id]` (GET, PATCH start/finish/abandon), `workouts/[id]/reps` (POST, PATCH), `users/me`.

**Done when:** each endpoint returns the `ApiResponse<T>` envelope, rejects bad input with 4xx, and one user can't read another user's workout.
✅ 48 end-to-end checks against Supabase with two throwaway users: envelope, 401 for guests, 400 for bad input and broken JSON, every trigger error mapped to a clear 4xx, idempotent retries, all-or-nothing batches, and user B gets 404 on everything of user A's.

---

## Phase 4 — App data hooks 🚩

- [x] 4.1 `use-session-user` (`staleTime: Infinity`), plus `useUpdateProfile`.
- [x] 4.2 `use-workout` (detail, plus start/finish/abandon mutations). Corrects for the phone's clock drift with the server's `serverTime`.
- [x] 4.3 `use-log-rep`: optimistic +1, a `client_event_id` per rep, safe retry after a dropped connection. Reps and undos go out one at a time and in order, and wait while offline. Also `useVoidRep` (live −1 and review voids).
- [x] 4.4 `use-workout-stats`.
- [x] 4.5 `use-workouts`: list (history, last attempt) and create (start screen).

✅ The cache logic (optimistic reps, rollbacks, voids, clock offset, retry rules) is unit tested. The hooks run for real once the Phase 5 screens use them.

Still to do: reps waiting to be sent while offline are lost if the page is refreshed before the connection returns. Saving them to the phone (TanStack Query persistence) can come later.

---

## Phase 5 — Screens (the full flow) 🚩

Goal: landing → sign up → start → live → summary → dashboard and history.

Design spec for every page: [screen-spec.md](screen-spec.md).

- [x] 5.1 Landing page `/`: what Cindy is, how it works, Get started. Refreshed 2026-12-08: the live screen in a phone shape in the hero, "How it works" as a looping carousel of real screenshots (`public/landing/*.webp`, placeholder wording), plus "What counts as a rep?" and "What you need" (with the privacy note). The live screen (with test modes) moved to `/practice` for now. Sign in, Create account (with Confirm password) and Check your email restyled to match. Redesigned 2026-12-10 for CindyScore (docs/design/landing-*.png): GET UP / MOVE / DO CINDY, the round on `secondary`, and Get started; the carousel and its sections are gone.
- [x] 5.2 Top navbar (hides on scroll, Menu dropdown) replacing the bottom nav, in the `(protected)` and `(session)` layouts. Dashboard built: Start or open workout, last workout vs best, best scores, history. Screens say Standard / Modified instead of Rx / Scaled.
- [x] 5.3 `/start`: Start and camera setup merged into one screen (no scroll). Workout tabs (Cindy · Pull-ups · Push-ups · Squats) in the navbar. Standard / Modified, note for Modified, camera tips, framing check, Start workout → 10 s get-ready countdown (ticks, no speech) → creates and starts the workout → live.
- [x] 5.4 Camera setup: part of `/start` (5.3). `src/lib/pose/framing.ts` implemented and tested; `/workouts/[id]/setup` redirects to `/start`.
- [x] 5.5 `/workouts/[id]/live`: built and connected to the server. Portrait, laid out like Start; the camera carries over from Start. Clock from the server's `started_at`, reps through `use-log-rep` (queued offline), −1 voids the last rep, tones only (no speech), Finish early / Abandon / Sound in the ⋯ menu, "Time!" then the summary after 5 s. The old `/practice` prototype is removed (practice lives in Start's tabs).
- [x] 5.6 Review merged into the summary (one screen, spec §9). Checking reps one by one (list, filters, remove, low-confidence flags) is set aside for later; the design is in `docs/mockups/check-your-reps.html`.
- [x] 5.7 `/workouts/[id]/summary` ("Check your reps"): score, best-score comparison, reps per movement, time, round times (`roundSplits` in `cindy.ts`, tested), camera vs. hand, note.
- [x] 5.8 `/dashboard`: built with 5.2.
- [x] 5.9 `/history`: level filter, progress chart, open workout (Resume), finished workouts by month with ▲/▼ against the last one at the same level and the best marked, abandoned ones behind a switch. Latest 100 for now ("Show older workouts" later).
- [x] 5.10 `/account`: name (Save), Sound switch, privacy note, Sign out with a confirm (red warning when reps are still unsent), the dark footer with the app version. Delete account is not in v1.
- [x] 5.11 Removed `src/components/placeholder.tsx` (and the old `SignOutButton`); every page is built.

**Done when:** one full Cindy attempt can be done start to finish and shows up in history after a refresh.

---

## Phase 6 — Real-world tuning 🚩

The detection is only tested on synthetic poses so far.

- [ ] 6.1 Run on real phones over HTTPS (`npm run dev:https`): iPhone Safari and Android Chrome. Check frame rate, wake lock, audio and camera switching.
- [ ] 6.2 Do real reps of each movement in the test modes and tune `src/lib/pose/movements.ts` from the live readouts.
- [ ] 6.3 Record landmark sequences of real reps as JSON fixtures in `src/lib/pose/__fixtures__/` and add replay tests (README "Rep Detection").
- [ ] 6.4 Decide camera placement for a full round: one spot that sees the bar, the floor and a standing body. Document it in `docs/cindy-rep-standards.md`.
- [x] 6.5 Portrait, decided 2026-12-06 (the start and live screens ask to turn the phone upright).
- [ ] 6.6 Stop false detections. Real use showed a hand close to the camera turning into a full skeleton. Today the tracker uses the lite model with its default confidence (0.5), the counter only checks landmark visibility, and nothing checks body proportions, sudden jumps or rep speed. Ideas, in the suggested order:
  - **Round 1 (quick):**
    - Raise the tracker's `minPoseDetectionConfidence`, `minPosePresenceConfidence` and `minTrackingConfidence` to about 0.7 (`use-pose-landmarker.ts`).
    - Check each landmark's `presence` as well as `visibility`.
    - Ask the camera for 30 fps.
    - Require the counted joints to be inside the frame, and the body to be a sensible size.
    - Set a minimum rep time (about 0.4–0.5 s, down and up) and a short pause after each counted rep.
  - **Round 2:**
    - A "Save replay" option in practice mode that saves landmarks only, never video, so real sets and the "hand" case become fixtures (6.3).
    - A body-proportions check: arm and leg segment ratios, shoulder width vs torso, left vs right.
    - A "no teleporting" filter: ignore frames where the skeleton's position or size jumps sharply.
  - **Later, if still needed:**
    - The `full` model instead of `lite` (on fast phones).
    - Lock onto the person's size and position from the start screen's framing check.
    - More movement shape checks (hips level in push-ups, feet planted in squats).
    - Dim the drawn skeleton when a frame is ignored.
    - Suggest the back camera when the phone is propped up.
  - All thresholds go in `movements.ts`; every check stays pure and tested in `src/lib/pose/`.
- [ ] 6.7 First real Cindy on the deployed site (2026-12-07), phone on the floor. Detection works overall. Tune later:
  - **Pull-ups:** after the first rep, one rep didn't count because the arms weren't seen as straight at the bottom, so it had to be redone. Check whether the "arms straight" angle is too strict, or whether the low camera angle makes the elbows look bent.
  - **Squats:** some reps were rejected as "hips not low enough". Check the depth threshold, which from the floor may read differently than from hip height.
  - **Push-ups:** counted correctly.
  - **To find out:** how much the floor-level camera angle causes these misses. Test the same reps with the phone at waist height before changing thresholds, and record them as fixtures (6.3).

---

## Phase 7 — Production setup 🚩

- [x] 7.1 🚩 **Pose model on the server:** a `prebuild` script runs `npm run pose:model`, so every build (Vercel included) copies the runtime from `node_modules` and downloads the model.
- [x] 7.2 Hosting: create the project (e.g. Vercel; its free Hobby plan is for non-commercial use) and connect the GitHub repo.
- [x] 7.3 Production env vars: Supabase URL and anon key, `DIRECT_URL`, Resend keys if used.
- [x] 7.4 Run migrations against the production database (same Supabase project as dev, so already done).
- [x] 7.5 Supabase Auth: set the production Site URL and **exact** redirect URLs (no `**` wildcards in production), and set `NEXT_PUBLIC_SITE_URL` (the app refuses to send sign-up emails in production without it). Give each environment (production, previews) its own `NEXT_PUBLIC_SITE_URL`, or email links from a preview land on production signed out.
- [x] 7.6 Headers in `next.config.ts`: `Permissions-Policy: camera=(self), microphone=(), geolocation=()` on every page; `/models/*` cached for a week, then refreshed in the background (names carry no version, so not `immutable`).
- [x] 7.7 App icons and favicon from the real logo (2026-12-07): `src/app/favicon.ico` (16/32/48) and `icon.svg` from the transparent logo, `apple-icon.png` (180) from the main one. Android 192/512 icons come with the install-to-home-screen manifest (optional, below).
- [ ] 7.8 Fill in `docs/cindy-product-brief.md`. Check `README.md` and `CLAUDE.md` still match the code (e.g. the root `proxy.ts` the README lists does nothing in Next.js 15).

---

## Phase 8 — Launch checks 🚩

- [ ] 8.1 `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` all pass.
- [ ] 8.2 On the deployed URL, with a fresh account on a real phone: sign up → confirm email → full Cindy → summary → history.
- [ ] 8.3 Security pass: RLS checked with two accounts, no secrets in client code, no video or landmarks sent to the server (check the browser's network tab).
- [ ] 8.4 Accessibility pass: contrast, focus states, screen reader labels on the live screen.

---

## Optional (can ship without)

- [ ] 💡 Welcome email with Resend (`src/emails/welcome.tsx`, `email.service.ts`, gated by `welcome_sent_at`). Needs a verified sending domain.
- [ ] 💡 Install to home screen: web app manifest and icons, so it opens full-screen like an app.
- [x] 💡 Sound on/off on the live screen (⋯ menu) and on Account. The camera turns off on its own when it's lost; there's no separate switch.
- [x] 💡 Same font on every device: Figtree (free, self-hosted by `next/font`) instead of Helvetica Neue, which needs a paid licence.

## Later (README roadmap, not v1)

Two-camera setup · other benchmark workouts (Mary, etc.) · rep-quality stats · realtime coach view.
