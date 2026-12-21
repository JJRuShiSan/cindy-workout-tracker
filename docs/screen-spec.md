# CindyTracker — Screen Spec (v1)

Every page in v1: what it's for, every element on it, the data it shows, every state it can be in, and where each button goes. Use it to design the frontend before Phase 5 builds it.

- **Built** means the page works today. **Placeholder** means only a title box exists.
- Data names in `code` are the fields the screen gets from its hook (Phase 4). The designs can rename the labels, but not invent data the API doesn't have.
- ❓ marks a decision still open. Settle it in the design.

---

## 0. Everything shared

### 0.1 The flow

```
Landing ──► Sign up ──► Check your email ──► (email link) ──► Dashboard
   │                                                            ▲
   └──► Sign in ────────────────────────────────────────────────┘

Dashboard ──► Start ──► Live ──► Summary ("Check your reps") ──► Dashboard
   ▲                      │         │
   │                      └─ Cancel ┴─ Abandon ──► Dashboard
   │
Top navbar menu: Dashboard · Start Cindy · History · Account · Sign out
```

### 0.2 Device and frame

- **Phone first.** Designs at 390 × 844 (iPhone 14/15). Also check 360 × 740 (small Android) and 430 × 932 (large iPhone).
- **On desktop** (≥ 600 px wide) the app is shown inside a phone frame (`PhoneFrame`), centred on a `backdrop` background. No separate desktop layout is needed.
- **The page never scrolls sideways.** Long lists (history) scroll vertically inside the page.
- **Safe areas:** respect the notch and home bar (`viewport-fit=cover`). Leave room at the bottom for the home indicator.
- **Short screens:** the code has `short` (≤ 720 px tall) and `tiny` (≤ 580 px) breakpoints for tightening spacing.
- **Orientation:** portrait. The start and live screens show "Turn your phone upright" when turned sideways (decided 2026-12-06).

### 0.3 Brand

| Token | Hex | Use |
| --- | --- | --- |
| `paper` | #F6F1EC | Page background |
| `surface` | #FFFCF8 | Cards, tiles, buttons |
| `sunken` | #EFE6DD | Progress tracks, pills, secondary fills |
| `line` | #E3D7CB | Hairline borders (decorative only) |
| `backdrop` | #E6DCD2 | Desktop area around the phone frame |
| `ink` | #1A151B | Main text |
| `ink-strong` | #040303 | Headings, the biggest numbers |
| `muted` | #5A4C43 | Secondary text |
| `accent` | #BF6B35 | Primary buttons, highlights (pressed: #93532D; accent text: #93532D) |
| `camera` | #1A151B | Camera area background |
| `success` | #2F7D4F (tint #E3F1E8; text on the tint: `success-text` #276B43, 5.5:1) | Counted rep, framing OK, best score |
| `danger` | #B42318 (tint #FBE9E6) | No rep, errors, abandon, final 10 seconds |

- **Font:** Figtree (free, self-hosted through `next/font`, so every device shows the same font), Tailwind `font-sans`, weights 300, 400, 500 and 700, chosen per element.
- **Contrast:** body text at least 4.5:1, large numbers at least 3:1. Never use `accent` (#BF6B35) for small text on `paper`; use `accent-text`.
- **Touch targets:** at least 44 × 44 px, and 64 px or more on the live screen.
- **No hover-only interactions.** Every button needs a visible pressed state and a visible keyboard focus ring.

### 0.4 Top navbar

- Shown on: Dashboard, History, Account and Summary (`AppShell`), and on Start in a compact form (logo mark · workout tabs · icon-only Menu, never hides). Hidden on: Landing, sign-in pages and Live.
- Dark (`night`) bar: logo and wordmark on the left (tap → Dashboard), a **Menu** button on the right.
- Hides after 12 px of scrolling down (once past the bar's height) and comes back after 12 px of scrolling up. Always shown near the top, while the menu is open, while focus is in it, and never hides with reduced motion.
- **Menu** (a disclosure, not an ARIA menu): name and email, then **Dashboard · Start Cindy · History · Account**, then **Sign out** (no confirm). While a workout is open, Start Cindy becomes **Resume workout · 12:41 left** (or **Continue setup**). Current page: `sunken` background, bold, accent bar, `aria-current="page"`. Escape or tapping outside closes it and returns focus to the button.
- **Words on screen:** never gym jargon. Rx → **Standard**, Scaled → **Modified**, PR → **best score**, AMRAP → "as many rounds as you can" (`src/lib/workout-labels.ts`).

### 0.5 Patterns used on many screens

| Pattern | When | Design needed |
| --- | --- | --- |
| Loading | First load of a page's data | Skeleton blocks shaped like the content (not a full-page spinner) |
| Refreshing | Data reloads in the background | Nothing visible, or a tiny indicator |
| Error | A load fails | Short message ("Couldn't load your workouts.") plus a **Try again** button |
| Offline | The phone has no connection | A slim banner: "You're offline. Reps are saved when you're back online." |
| Signed out | The session expires | Redirect to Sign in, then back to the same page |
| Toast | A quick result ("Name saved", "Couldn't save that rep") | Small bar at the bottom of the screen, gone after ~3 s |
| Confirm sheet | Destructive actions (abandon, sign out ❓) | Bottom sheet with title, one sentence, a danger button and Cancel. It exists already (`ConfirmSheet`). |
| Score | Anywhere a score appears | Always `rounds+reps` (e.g. `14+12`), with "rounds · reps" spelled out where there's space. `ScoreBadge` exists. |
| Level tag | Next to every score | Small pill: "Standard" or "Modified" |
| Dates | Lists and headers | "Today", "Yesterday", or "Fri 5 Dec". Times as "6:42 pm". Use the phone's locale. |

### 0.6 Error messages from the server

The screens show these in plain words (each comes from the API as a code):

| Code | When | Suggested text |
| --- | --- | --- |
| `workout_in_progress` | Starting when another workout is already live | "You have a workout in progress." + **Resume** / **Abandon it** |
| `rep_out_of_order` | A rep doesn't match the expected movement | "That rep didn't fit the round order, so it wasn't saved." |
| `time_cap_exceeded` | A rep after 20:00 (or sent more than 60 s late) | "Time was up, so that rep wasn't counted." |
| `workout_not_live` | A rep on a workout that isn't running | "This workout isn't running." |
| `rep_change_not_allowed` | An undo that isn't the latest rep, or a review void that breaks the order | "That rep can't be removed." (Checking reps, later: "Removing it would break the round order.") |
| `invalid_workout_change` | e.g. finishing a workout that never started | "That can't be done to this workout." |
| `not_found` | A workout that isn't yours or doesn't exist | The Not found page (§13.1) |
| `network_error`, `service_unavailable`, `internal_error` | Connection or server trouble | "Something went wrong. Try again." (retried automatically first) |

---

## 1. Landing — `/`

**Status:** Built (from the user's mockup). The old live screen prototype (once at `/practice`) is gone: practice is in Start's tabs.
**Who:** Guests. Signed-in visitors are redirected to the Dashboard.

### Content, top to bottom
1. **Logo / wordmark:** "CindyTracker".
2. **Headline:** what it does in one line, e.g. "Your phone counts your Cindy."
3. **Subline:** "Prop it up, press start, do the work. Pull-ups, push-ups and squats are counted on your phone."
4. **What Cindy is:** a small card or table:
   - 20 minutes, as many rounds as you can.
   - One round = 5 pull-ups → 10 push-ups → 15 air squats (30 reps).
   - Score = rounds + extra reps, e.g. `14+12`.
5. **How it works:** 3 steps with icons:
   1. Set the phone 2–3 m away, side-on.
   2. The app checks that it can see you (and the bar).
   3. Start. Every full rep is counted; half reps get a "no rep".
6. **Privacy promise:** "Video never leaves your phone. Only the rep count is saved."
7. **Primary button:** **Get started** → `/signup`.
8. **Secondary link:** "I have an account · **Sign in**" → `/login`.
9. ❓ An illustration or animation of the three movements.

### States
- None beyond the static page. No navbar.

---

## 2. Sign in — `/login`

**Status:** Built (can be restyled).
**Who:** Guests. Signed-in users are sent to the Dashboard.

### Content
1. **Title:** "Sign in".
2. **Subline:** "Welcome back. Ready for another Cindy?"
3. **Email field:** label "Email", `type=email`, autocomplete `email`.
4. **Password field:** label "Password", autocomplete `current-password`, with a **Show password** toggle (eye icon).
5. **Primary button:** **Sign in**. While sending: disabled, "Signing in…".
6. **Link:** "New here? **Create account**" → `/signup`.
7. **Link:** "Forgot Password?" (accent, underlined, centred under SIGN IN) → `/forgot-password`.

### States and messages
| State | Text | Where |
| --- | --- | --- |
| Empty email | "Enter your email" | Under the field |
| Bad email | "Enter a valid email address" | Under the field |
| Empty password | "Enter your password" | Under the field |
| Wrong details | "Wrong email or password." | Banner above the button |
| Email not confirmed | "Confirm your email first. The link is in your inbox (check spam too)." | Banner |
| Too many tries | "Too many attempts. Wait a few minutes and try again." | Banner |
| Link expired (from an email link) | "That link has expired. Sign in, or ask for a new one with Forgot Password or Sign Up." | Banner |
| Link didn't work | "That link didn't work. It may have been used already, or opened in a different browser from the one you asked for it in. Try signing in, or ask for a new link." | Banner |
| Other | "Something went wrong. Try again." | Banner |

- The email stays filled in after an error, and the password is cleared.
- After signing in → the page they were trying to open (`?next=`), otherwise Dashboard.

---

## 3. Create account — `/signup`

**Status:** Built (can be restyled).
**Who:** Guests.

### Content
1. **Title:** "Create account".
2. **Subline:** "Save every attempt and track your best score."
3. **Name field (optional):** label "Name (optional)", max 40 characters. Shown on the dashboard greeting.
4. **Email field.**
5. **Password field:** 8–72 characters, with a **Show password** toggle and a hint "At least 8 characters".
6. **Primary button:** **Create account** ("Creating account…" while sending).
7. **Link:** "Already have an account? **Sign in**".
8. ❓ A small privacy line: "Video never leaves your phone."

### States and messages
| State | Text |
| --- | --- |
| Name too long | "Keep your name under 40 characters" |
| Password too short / long | "Use at least 8 characters" / "Use at most 72 characters" |
| Weak password | "Choose a stronger password." |
| Sign-up turned off | "Sign-up is turned off right now." |
| Address can't receive mail | "That email address can't receive mail. Try another one." |
| Rate limited, other | Same as Sign in |

- An email that already has an account still goes to "Check your email" (on purpose, so the form never reveals who has an account).
- Success → `/signup/confirm`.

---

## 4. Check your email — `/signup/confirm`

**Status:** Built.

### Content
1. **Icon:** envelope.
2. **Title:** "Check your email".
3. **Text:** "We sent a link to **you@example.com**. Open it **in this browser** to finish creating your account."
4. **Tip:** "Can't find it? Check spam."
5. **Link:** "Back to **Sign in**".
6. ❓ "Resend email" (not built).

---

## 4b. Forgot password — `/forgot-password`

**Status:** Built (Figma). **Who:** Guests.

1. **Card** (354 × 329, same as the check-your-email card): title "Enter Your Email!", text "Please enter email address so we can check and let you change your password" (same positions as the check-your-email screen), **Email** field, **SUBMIT**.
2. Sends a reset link with `resetPasswordForEmail`. Always goes to `/forgot-password/sent` ("Check Your Email!", "If that email has an account, we sent a link to change your password.", DONE → `/login`), so it never says whether an account exists. The sent screen has no Figma of its own.
3. The link lands on `/api/auth/callback?next=/reset-password`, which signs the person in. Supabase → Authentication → URL Configuration → Redirect URLs must allow `<site>/api/auth/callback**`, or the link falls back to the Site URL. Like the sign-up link, it only works in the browser that asked for it.
4. ❓ No captcha here yet (captcha is its own change). Supabase's captcha setting also covers this call, so add it before turning captcha on.

## 4c. Change password — `/reset-password`

**Status:** Built (Figma). **Who:** Signed in through the reset link (guests go to `/login`).

1. Same card as sign-up: **Email** (the account the link signed in, read-only), **New Password**, **Confirm New Password**, **CHANGE PASSWORD**.
2. Same rules as sign-up (8 to 72 characters, both must match). A password equal to the old one is refused.
3. A successful change also signs out every other session. A prompt says "Password changed successfully"; **OK** → Dashboard.

---

## 5. Dashboard — `/dashboard`

**Status:** Built. **Navbar:** yes.
**Data:** `useSessionUser()` → `displayName`, `email`. `useWorkoutStats()` → `prs.rx`, `prs.scaled`, `trend`, `completedCount`. `useWorkouts({ limit: 5 })` → recent attempts (`status`, `scaling`, `score`, `startedAt`, `createdAt`).

### Content, top to bottom
1. **Greeting:** "Hi, {displayName}." (or "Hi there."), and the date, or "Ready for your first Cindy?" for new users.
2. **Start tile** (copper, full width) → `/start`. Replaced by the **open workout tile** while a workout is open:
   - Running: live countdown "12:41 left of 20:00", time bar, score so far, start time. **Resume workout** → live; **Abandon workout** (confirm sheet).
   - Time ran out: "Your workout ran out of time", score so far, **Finish and see score** (finish, then the summary); Abandon.
   - Still in `setup`: "Camera setup not finished", **Continue setup** → setup; **Discard this workout** (confirm sheet).
3. **Last workout** (full width, → its summary): score, level tag, and a ring with the score as a share of the best score at the same level ("90% of your best", "44 reps short of your best Standard score, 15+4"). A new best shows a green full ring and "New best score"; a tie says "Matched".
4. **Best Standard** and **Best Modified** (half width each, → that summary). Empty: dashed card "No Modified score yet / Choose Modified when you start."
5. **History** (full width, → `/history`): "{completedCount} Cindys completed".
6. Privacy line: "Video never leaves your phone. Only your rep counts are saved."

The progress chart lives on History (❓6 settled).

### States
- **Brand new (no completed workouts):** "Your first Cindy" start tile plus a "Before you start" tips card (not a button). No score tiles.
- **Loading:** skeletons shaped like the greeting and tiles.
- **Scores fail to load:** one error card with **Try again**; the Start tile still works.

---

## 6. Start and camera setup — `/start`

**Status:** Built. **Navbar:** compact, with the workout tabs. **No page scroll** (fits 390 × 844 and 360 × 740).
**Data:** `useWorkouts` (an open workout), `useCreateWorkout` + `useWorkoutAction` (via `useLaunchWorkout`). Device hooks: camera, pose landmarks, framing check. This is the **only screen that asks for the camera** (with Live after it).

Start and Setup are one screen (decided 2026-12-06): fewer taps, and leaving before Start costs nothing because no workout exists yet.

### Navbar
Logo mark (→ Dashboard) · tabs **Cindy · Pull-ups · Push-ups · Squats** · icon-only **Menu**. The tabs lock during the get-ready countdown.

### Cindy tab, top to bottom
1. **20:00** and **Score 0+0**, the time bar, "As many rounds as you can in 20 minutes".
2. **Camera card** (takes the leftover height):
   - Off: "Set up your camera" + tips (2–3 m away, side-on; bar and floor in view; propped upright) + "Video never leaves this phone".
   - On: skeleton overlay, checks **Whole body** and **Bar in view** (hands seen above the head once), and a hint: "Step into view", "Move back · whole body in view", "Move the phone further away", "Hang from the bar for a second", "✓ Looking good" (green border).
   - Blocked / missing / busy camera: the `CameraView` messages.
3. Round chips: 5 Pull-ups · 10 Push-ups · 15 Squats.
4. **Standard / Modified** (Radix RadioGroup, default Standard) + one `LEVEL_HINT` line.
5. **Add a note** row, **Modified only** (≤ 280 characters, typed in a bottom sheet).
6. **Main button** (one at a time): **Turn on camera** → **Start anyway** (outlined, checks not passed) → **Start workout** (checks passed) → **Cancel** during the countdown. Camera blocked: **Start without camera** ("You'll count every rep with +1").

### Starting
- **Start workout** → a **10 s get-ready countdown** over the camera ("Get to the bar · Pull-ups first · 5 reps"), with a **tick** each second and a tone at Go. **No speech.**
- During it the workout is created (`setup`); at Go it is started (the server sets the start time) → `/workouts/[id]/live`.
- **Cancel**, or leaving the page before Go, abandons the new workout. A workout left in `setup` from before is abandoned when a new one starts.
- Error: "Couldn't start a workout. Check your connection and try again." + **Try again**. Another workout running: "You already have a workout in progress."

### A workout already running
The open-workout card (Resume / Abandon, or Finish and see score when time ran out) replaces the camera card and the start controls.

### Practice tabs (Pull-ups · Push-ups · Squats)
Big count, "Not saved", "No clock. Just try it.", the camera (same stream), and −1 / +1. The measured angles are not shown to users. Nothing is saved.

---

## 7. Setup — merged into Start

`/workouts/[id]/setup` redirects to `/start`. Everything it was going to show is on the Start screen (§6).

---

## 8. Live — `/workouts/[id]/live`

**Status:** Built. **Navbar:** no. **Screen stays awake.** Must be readable from **3 m**. **Portrait only.**
**Data:** `useWorkout(id)` (start time, count, status), `useCountdown`, `nextMovement(totalReps)`, `useLogRep` / `useVoidRep` (optimistic, queued offline), `useSaveStatus`. Device: the camera **carries over from Start** (no second "Turn on camera"), pose detection, rep counter.

Decided 2026-12-06: portrait; **tones only, nothing spoken**; no screen flashes for now; "Time!" goes to the summary on its own 5 s after the workout is saved.

### Layout, top to bottom
Everything down to the round chips sits where it was on Start, so at Go the same screen comes alive.
1. **Dark top bar:** Standard / Modified tag · "Saved" (offline: "Saving later · 3 reps") · **⋯** menu.
2. **Clock** (`19:42`) and **Score** (`3+3`), then the time bar. Last minute: copper + "1 min left". Last 10 s: red, blinking, "10 s".
3. **"Round 4 · 3 rounds + 3 reps"**.
4. **Camera card** (the rest of the height): skeleton overlay and one hint line at the bottom ("Pull · chin over the bar", …). The line also shows "No rep · go lower" (red) and "✓ Pull-ups done · push-ups now" (green). "Round 5 · 4 rounds done · pull-ups next" shows across the card when a round ends. No camera-switch button here.
5. **Round chips**: current movement copper, finished ones ticked.
6. **Count row:** **−1** (left edge) · movement name over the count, e.g. **3**/5 (the biggest thing on screen) · **+1** (right edge).
   - **+1** adds a rep of the current movement by hand. **−1** removes the last counted rep (camera or by hand); it works across a set boundary.

### Sounds (tones only)
| Event | Tone |
| --- | --- |
| Rep counted (camera) | Short high beep |
| No rep | Low buzz |
| +1 / −1 by hand | Soft click |
| Set done | Two rising notes |
| Round done | Three rising notes |
| 1:00 left | Two long notes |
| Each of the last 10 s | Dry tick |
| 0:00 | Long buzzer |
| Rep refused, offline, camera lost | None (on screen only) |

Sound on/off is in the ⋯ menu and is remembered on the phone. Tones play only for changes seen on this screen (opening it in the last minute doesn't play the 1:00 tone).

### Time's up
1. At 0:00 counting stops (camera and ±1).
2. Full-screen **"Time!"**, "Final score", the score (e.g. `14+12`, "14 rounds + 12 reps").
3. The workout is finished after every queued rep is sent ("Saving your reps…"), then a 5 s bar fills ("Your summary opens in 5 seconds") and the summary (§9) opens. **See your score now** goes at once.

### Menu (⋯)
"The clock keeps running." · **Finish early** → "Finish now? Your score so far is 9+4." (**Keep going** / **Finish**, copper) → Summary · **Sound** switch · **Abandon workout** → "Abandon this workout? It won't count towards your records." (red) → Dashboard. Counting doesn't pause while the menu is open.

### Other states
| State | Show |
| --- | --- |
| Opened after a refresh | Same clock and count, from the server. The camera card shows **Camera paused** + **Turn on camera**. |
| Camera lost (another app, permission revoked, phone locked) | **Camera paused** ("The clock keeps running. Count with +1 until it's back.") + **Turn on camera**. ±1 still work. |
| Rep refused by the server | The count drops back; a message over the bottom of the camera card for 3 s (§0.6). No sound. |
| Offline | "Saving later · N reps" in the top bar; reps are sent when the connection is back. |
| Workout not started yet | Go to `/start` |
| Workout finished / abandoned | Go to its Summary / the Dashboard |
| Phone turned sideways | "Turn your phone upright · CindyTracker works in portrait for now." |

---

## 9. After the workout ("Check your reps") — `/workouts/[id]/summary`

**Status:** Built (decided 2026-12-06: Review and Summary are one screen, from the user's sketch). **Navbar:** yes.
**Data:** `useWorkout(id)` → `score`, `totalReps`, `scaling`, `notes`, `startedAt`, `endedAt`, `reps`. `useWorkoutStats()` → `prs` and `trend` for the comparison. `summarizeWorkout()` (`src/lib/workout-summary.ts`) and `roundSplits()` (`cindy.ts`) do the maths.

Time!, Finish early and the dashboard's **Finish and see score** open it with `?from=live`, which titles it **"Check your reps"**. Opened later (dashboard, history) it's titled **"Your workout"**.

### Content, top to bottom
1. **Pill heading** ("Check your reps" / "Your workout"), then the level tag and the date, e.g. "Standard · Today · 6:42 pm".
2. **Score:** "Score:" on the left, a very large `14+12` on the right, "14 rounds · 12 reps" under it, then a dark rule.
3. **Best-score card:**
   - Below the best: "Your best Standard score is 15+3", a progress bar, "21 reps more to match it".
   - Matched: "Matched your best Standard score".
   - The best: right after the workout "New best Standard score!" (or "Your first Standard Cindy!"), later "Your best Standard score" (success colours).
   - Abandoned: "Abandoned · not counted. This score doesn't count toward your best." (and an "Abandoned" tag by the date).
4. **Summary** (cards):
   - **Total reps**, with one bar split by movement and the counts under it (pull-ups · push-ups · air squats).
   - **Time** ("20:00, the full 20 minutes" or "Finished early") and **Per round** (average of the completed rounds).
   - **Round times:** a bar per round, the fastest green and the slowest copper (labelled with their times), the unfinished round striped. The key spells out fastest, slowest and "Round 15 · 12 of 30 reps".
   - **How reps were counted:** by camera · by hand · removed.
   - **Your note**, if there is one.
5. A dark rule, then **Done** (primary) → Dashboard, with "Saved. Done takes you back home."

### States
- **Zero reps:** `0+0` and "No reps were counted · Next time, make sure your whole body is in the picture before you start." instead of the summary.
- **Finish still being sent** (finished early offline, or "See your score now" before it's saved): the screen shows, with "Saving your workout…" or "You're offline. Your workout is saved when you're back online."; Time shows "–" until the end time is known.
- **Workout still running:** go to Live. **Still in setup:** go to Start.
- **Loading:** skeleton blocks. **Error:** "Couldn't load your workout." + **Try again**, and a link to the dashboard.

### Later: checking reps one by one (set aside for v1)
v1 only counts reps. The approved design for checking them is kept in `docs/mockups/check-your-reps.html` and noted in `summary-screen.tsx`:
- A "6 reps to check · Show" button in the counted card, and a **Your reps** section under the summary.
- Filter chips All · To check · By hand · Removed, sticking to the top.
- Reps grouped by round (newest round open, older rounds folded to one line each) and by movement. Each row: rep number, time into the workout, Camera/Hand, a "Check this one" tag for low camera confidence (threshold ❓, e.g. 0.6).
- **Remove** behind a confirm sheet ("Remove rep #430? It won't count."). Removing is permanent: the server voids reps and can't bring them back, so there's no Undo.
- The app checks the round order itself and says at once "Removing it would break the round order" when a later rep depends on it; the server refuses it anyway.
- Adding a missed rep isn't supported by the server.

---

## 10. Summary — merged into §9

Review and Summary are one screen (§9), at `/workouts/[id]/summary`. `/workouts/[id]/review` no longer exists.

---

## 11. History — `/history`

**Status:** Built (from the user's sketch; decided 2026-12-06). **Navbar:** yes.
**Data:** `useWorkouts({ limit: 100 })` → every workout (`status`, `scaling`, `score`, `totalReps`, `notes`, `startedAt`, `createdAt`), newest first. `useWorkoutStats()` → `prs` (the best at each level), `trend` (chart, latest 50 completed). `src/lib/history.ts` works out each card's progress and the month groups.

### Content, top to bottom
1. **Pill heading** "History".
2. **Filter** on the right: "Show" **All · Standard · Modified** (not by week or day: people do Cindy 1–3 times a week, and the month groups already sort by time). It filters the chart and the list.
3. **"Your progress" chart:** score per completed workout over time, in rounds, one line per level (Standard dark with round dots, Modified copper with square dots), each level's best labelled "Best 15+3". Legend with each level's best; "Latest: Fri 4 Dec · Standard · 14+12" under it; a line explaining ▲/▼. No tapping on dots (too small to tap). A hidden table repeats the data for screen readers.
4. **Open workout** (if any), on top: "In progress · Standard · 3+4 so far · Started 7:05 am" + **Resume** (or "Not started yet" + **Continue setup**). No Abandon here.
5. **Finished workouts by month** ("December 2026 · 2 workouts"), each a tile like the dashboard's:
   - Left: the day, the level tag and the time. Right: the score, and under it:
     - **▲ 17 reps** (green) / **▼ 21 reps** (muted, not red): more or fewer than the last completed workout at the same level. "Same as last time" (muted) on a tie.
     - **🏆 Best** on the best one at each level; "First Standard" on the first one.
   - The note, one line, under a hairline.
   - Tap → that workout's summary ("Your workout").
6. **Show abandoned workouts** switch at the end (only when there are some; off by default): "1 hidden · never counted in your best". Abandoned cards: dashed border, no fill, muted score, "Abandoned" tag.
7. **End line:** "That's everything · 12 workouts since Sat, Oct 10", or "Showing your latest 100 workouts" when there are more.

### States
- **Empty:** "No workouts yet · Your scores and progress show up here after your first Cindy." + **Start Cindy**.
- **Nothing at the chosen level:** "No Modified workouts finished yet."
- **Loading:** skeleton (filter, chart, rows). **Error:** "Couldn't load your history" + **Try again**.
- **More than 100 workouts:** only the latest 100 are listed for now; the oldest one's ▲/▼ isn't shown (its previous workout isn't loaded), and Best waits for the stats (the real best may be older). ❓ Later: "Show older workouts" (paging by date).

---

## 12. Account — `/account`

**Status:** Built (from the user's sketch; decided 2026-12-06). **Navbar:** yes.
**Data:** `useSessionUser()` → `displayName`, `email`, `createdAt`. `useUpdateProfile()` → save the name. Sound: kept on this phone (Zustand store, shared with the live screen's ⋯ menu), not on the server.

### Content, top to bottom
1. **Pill heading** "Account".
2. **Who you are:** the name, large ("Hi there" when none is set), the email, "Member since December 2026", then a dark rule.
3. **Settings:**
   - "During a workout" card: the **Sound** switch ("Tones during the workout").
   - Privacy card: "Video never leaves your phone · We store your account, your workouts and each rep's time and movement."
4. A dark rule, then **Profile:** "Change your name" card: the Name field (up to 40 characters, with a counter), "Leave it empty and we'll just say 'Hi there'.", and a **Save** button that stays off until the name changed. Saved: a "Name saved" toast. Failed: "Couldn't save your name. Check your connection and try again." (the typing is kept).
5. **Sign out** (outlined) → confirm sheet "Sign out? Your workouts stay saved. Sign in again to see them." (**Cancel** / **Sign out**, copper). When reps are still waiting to be sent: "3 reps haven't been saved yet. Signing out now loses them." with a red **Sign out**.
6. The dark footer from the landing page, with the app version ("Version 0.1.0").

### Not in v1
- **Delete account** (no server endpoint yet). When it comes: a red button, set apart from Sign out, behind a confirm sheet.
- Default level and the get-ready countdown setting (not wanted).
- ❓ Camera tips: later, as a second row in the "During a workout" card.

---

## 13. System screens

### 13.1 Not found
- "We couldn't find that page" (or "That workout isn't here" for a workout link) + **Go home**.

### 13.2 Something went wrong
- "Something went wrong" + **Try again** + **Go home**. For crashes the page can't recover from.

### 13.3 Old or unsupported browser
- Camera or pose detection not supported: "This browser can't run the camera counter. Try Safari on iPhone or Chrome on Android." You can still use +1 / −1 by hand ❓.

### 13.4 Install to home screen ❓ (optional, after v1)
- A one-time tip on the Dashboard: "Add CindyTracker to your home screen for a full-screen app."

### 13.5 App icon and favicon
- Done (7.7): the favicon (`favicon.ico`, 16/32/48) and `icon.svg` use the transparent logo; the Apple touch icon (180 × 180, no transparency on iOS) uses the main logo (`src/components/brand/logo.svg`). Android icons (192, 512) come with the web app manifest (13.4).
- The logo mark on screen is `LogoMark` (`src/components/brand/logo.tsx`), a rounded tile; the source SVG is square.

---

## 14. Open decisions (❓ summary)

1. ~~Portrait or landscape live screen~~ Settled: portrait, with the "Turn your phone upright" message (decided 2026-12-06).
2. ~~Where the test modes go~~ Settled: tabs in the Start screen's navbar (§6).
3. ~~Centre Start button in the bottom nav~~ Settled: no bottom nav; Start is the Dashboard's first tile and a menu item (§0.4).
4. ~~Bottom nav on Start and Summary~~ Settled: the top navbar shows on all of them (§0.4).
5. ~~A countdown before the clock starts~~ Settled: 10 s, ticks only, no speech (§6).
6. ~~Progress chart on the Dashboard or on History~~ Settled: on History (§11).
7. The low-confidence threshold for checking reps (later, §9).
8. ~~Confirm before removing a rep~~ Settled: yes, when checking reps comes (§9). ~~Confirm before signing out~~ Settled: yes (§12).
9. ~~Note field only for Modified~~ Settled: Modified only (§6).
10. ~~Summary page for abandoned workouts~~ Settled: yes, with "Abandoned · not counted" (§9).
11. ~~"Start anyway"~~ Settled: always available once the camera is on; "Start without camera" when it's blocked (§6).
12. Signed-in visitors on the Landing page (§1).
