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

Dashboard ──► Start ──► Setup ──► Live ──► Review ──► Summary ──► Dashboard
   ▲                      │         │
   │                      └─ Cancel ┴─ Abandon ──► Dashboard
   │
Bottom nav: Dashboard · History · Account
```

### 0.2 Device and frame

- **Phone first.** Designs at 390 × 844 (iPhone 14/15). Also check 360 × 740 (small Android) and 430 × 932 (large iPhone).
- **On desktop** (≥ 600 px wide) the app is shown inside a phone frame (`PhoneFrame`), centred on a `backdrop` background. No separate desktop layout is needed.
- **The page never scrolls sideways.** Long lists (history, review) scroll vertically inside the page.
- **Safe areas:** respect the notch and home bar (`viewport-fit=cover`). Leave room under the bottom nav for the home indicator.
- **Short screens:** the code has `short` (≤ 720 px tall) and `tiny` (≤ 580 px) breakpoints for tightening spacing.
- **Orientation** ❓: the README asks for a landscape live screen, but today's build is portrait with a "Turn your phone upright" message when turned sideways (Phase 6.5 decides). Design the live screen in **portrait**, and show what you'd do in landscape if you want it.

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
| `success` | #2F7D4F (tint #E3F1E8) | Counted rep, framing OK, PR |
| `danger` | #B42318 (tint #FBE9E6) | No rep, errors, abandon, final 10 seconds |

- **Font:** Helvetica Neue (Tailwind `font-sans`), weights 300, 400, 500 and 700, chosen per element. Android and Windows fall back to Arial unless the font is self-hosted (needs a licence).
- **Contrast:** body text at least 4.5:1, large numbers at least 3:1. Never use `accent` (#BF6B35) for small text on `paper`; use `accent-text`.
- **Touch targets:** at least 44 × 44 px, and 64 px or more on the live screen.
- **No hover-only interactions.** Every button needs a visible pressed state and a visible keyboard focus ring.

### 0.4 Bottom nav

- Shown on: Dashboard, History, Account, and the Review and Summary screens (❓ or hide it there to keep people in the flow).
- Hidden on: Landing, sign-in pages, Start (❓), Setup and Live.
- Three tabs, each with an icon and a label (lucide-react icons are already installed):
  1. **Home** → `/dashboard`
  2. **History** → `/history`
  3. **Account** → `/account`
- Active tab: filled icon or accent colour, plus `aria-current="page"`.
- ❓ A centre "Start" button in the nav, or keep Start on the dashboard only.

### 0.5 Patterns used on many screens

| Pattern | When | Design needed |
| --- | --- | --- |
| Loading | First load of a page's data | Skeleton blocks shaped like the content (not a full-page spinner) |
| Refreshing | Data reloads in the background | Nothing visible, or a tiny indicator |
| Error | A load fails | Short message ("Couldn't load your workouts.") plus a **Try again** button |
| Offline | The phone has no connection | A slim banner: "You're offline. Reps are saved when you're back online." |
| Signed out | The session expires | Redirect to Sign in, then back to the same page |
| Toast | A quick result ("Name saved", "Couldn't save that rep") | Small bar above the bottom nav, gone after ~3 s |
| Confirm sheet | Destructive actions (abandon, sign out ❓) | Bottom sheet with title, one sentence, a danger button and Cancel. It exists already (`ConfirmSheet`). |
| Score | Anywhere a score appears | Always `rounds+reps` (e.g. `14+12`), with "rounds · reps" spelled out where there's space. `ScoreBadge` exists. |
| Rx / Scaled tag | Next to every score | Small pill: "Rx" or "Scaled" |
| Dates | Lists and headers | "Today", "Yesterday", or "Fri 5 Dec". Times as "6:42 pm". Use the phone's locale. |

### 0.6 Error messages from the server

The screens show these in plain words (each comes from the API as a code):

| Code | When | Suggested text |
| --- | --- | --- |
| `workout_in_progress` | Starting when another workout is already live | "You have a workout in progress." + **Resume** / **Abandon it** |
| `rep_out_of_order` | A rep doesn't match the expected movement | "That rep didn't fit the round order, so it wasn't saved." |
| `time_cap_exceeded` | A rep after 20:00 (or sent more than 60 s late) | "Time was up, so that rep wasn't counted." |
| `workout_not_live` | A rep on a workout that isn't running | "This workout isn't running." |
| `rep_change_not_allowed` | An undo that isn't the latest rep, or a review void that breaks the order | "That rep can't be removed." (Review: "Removing it would break the round order.") |
| `invalid_workout_change` | e.g. finishing a workout that never started | "That can't be done to this workout." |
| `not_found` | A workout that isn't yours or doesn't exist | The Not found page (§13.1) |
| `network_error`, `service_unavailable`, `internal_error` | Connection or server trouble | "Something went wrong. Try again." (retried automatically first) |

---

## 1. Landing — `/`

**Status:** Placeholder role. Today `/` shows the live screen with test modes. In Phase 5 it becomes the landing page (5.1), and the live screen moves to `/workouts/[id]/live`.
**Who:** Guests. ❓ Signed-in visitors go straight to the Dashboard, or see the landing page with "Go to dashboard".

### Content, top to bottom
1. **Logo / wordmark:** "CindyTracker".
2. **Headline:** what it does in one line, e.g. "Your phone counts your Cindy."
3. **Subline:** "Prop it up, press start, do the work. Pull-ups, push-ups and squats are counted on your phone."
4. **What Cindy is:** a small card or table:
   - 20-minute AMRAP (as many rounds as possible).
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
- None beyond the static page. No bottom nav.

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
7. ❓ "Forgot password?" (not built; needs a reset flow, not in v1).

### States and messages
| State | Text | Where |
| --- | --- | --- |
| Empty email | "Enter your email" | Under the field |
| Bad email | "Enter a valid email address" | Under the field |
| Empty password | "Enter your password" | Under the field |
| Wrong details | "Wrong email or password." | Banner above the button |
| Email not confirmed | "Confirm your email first. The link is in your inbox (check spam too)." | Banner |
| Too many tries | "Too many attempts. Wait a few minutes and try again." | Banner |
| Link expired (from an email link) | "That confirmation link has expired. Sign in, or sign up again to get a new one." | Banner |
| Link didn't work | "That link didn't work. It may have been used already, or opened in a different browser from the one you signed up in. Try signing in." | Banner |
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

## 5. Dashboard — `/dashboard`

**Status:** Placeholder. **Bottom nav:** yes (Home).
**Data:** `useSessionUser()` → `displayName`, `email`. `useWorkoutStats()` → `prs.rx`, `prs.scaled`, `trend`, `completedCount`. `useWorkouts({ limit: 5 })` → recent attempts (`status`, `scaling`, `score`, `startedAt`, `createdAt`).

### Content, top to bottom
1. **Greeting:** "Hi, {displayName}" (or "Hi there" with no name). ❓ The date under it.
2. **Workout in progress banner** (only when a recent workout has `status: in_progress`):
   - "Workout in progress · {time left} left" (time from `startedAt`).
   - **Resume** → `/workouts/[id]/live`.
   - If the 20:00 is already over: "Your last workout ran out of time" + **Finish and review**.
3. **Unfinished setup banner** (❓, when a recent workout is still `setup`): "You started setting up a workout" + **Continue** → setup, or **Discard** (abandon).
4. **Start button:** big primary **Start Cindy** → `/start`. Disabled ❓ while a workout is in progress.
5. **Personal records:** two cards side by side:
   - **Rx:** score from `prs.rx.score` (e.g. `14+12`, big), the date from `prs.rx.startedAt`, and a tap target → that workout's summary.
   - **Scaled:** the same from `prs.scaled`.
   - Empty card: "No Rx score yet" / "No Scaled score yet".
6. **Last attempt:** one row: date, Rx/Scaled tag, score, and "vs. PR" (e.g. "2 reps off your PR" or "New PR!"). Tap → summary.
7. **Progress chart** (❓, could live on History instead): total reps per completed attempt from `trend`, coloured by Rx / Scaled, with the PR marked.
8. **Count:** "{completedCount} Cindys completed".

### States
- **Brand new (no workouts):** hide PR cards and the chart. Show a welcome card instead: "Your first Cindy" + a short "how to set up your phone" tip + **Start Cindy**.
- **Loading:** skeleton cards.
- **Error:** see §0.5.

---

## 6. Start — `/start`

**Status:** Placeholder. **Bottom nav:** ❓ (suggest hidden; show a back arrow to the Dashboard).
**Data:** `useCreateWorkout()`.

### Content
1. **Back** arrow → Dashboard.
2. **Title:** "Start Cindy".
3. **The workout:** a small card: "20:00 AMRAP · 5 pull-ups · 10 push-ups · 15 air squats".
4. **Scaling choice** (radio cards, required, default Rx):
   - **Rx:** "As written: strict or kipping pull-ups, full push-ups, air squats."
   - **Scaled:** "Any changes, e.g. ring rows or knee push-ups."
   - (Radix RadioGroup is installed for this.)
5. **Note field** (optional, up to 280 characters, with a counter): placeholder "e.g. ring rows instead of pull-ups". ❓ Show it only when Scaled is picked.
6. **Primary button:** **Next: set up camera**. While sending: "Getting ready…".
   - Creates the workout (status `setup`) → `/workouts/[id]/setup`.
7. **Privacy line:** "Next, we'll ask to use your camera. Video stays on this phone."

### States
- **Error creating:** banner "Couldn't start a workout. Try again."
- If a workout is already in progress, this page shouldn't be reachable (see Dashboard). ❓ If someone lands here anyway: banner "You have a workout in progress" + **Resume**.

---

## 7. Setup (camera check) — `/workouts/[id]/setup`

**Status:** Placeholder (the camera and skeleton overlay already work on today's live screen). **Bottom nav:** no. **Screen stays awake.**
**Data:** `useWorkout(id)` → `scaling`, `status`. Device hooks: camera, pose landmarks, framing check (`ok`, or `no_person` / `partial_body` / `bar_not_visible` / `too_close`). This is the **only screen that asks for the camera.**

### Step A — Before camera permission
1. **Close (✕)** → confirm "Cancel this workout?" → abandons it → Dashboard.
2. **Title:** "Set up your camera".
3. **Explanation:**
   - "Your camera watches each rep. Video is processed on this phone and never uploaded or saved."
   - "Only your rep count is saved."
4. **Placement tips** (illustration ❓):
   - Phone 2–3 m away, side-on to you.
   - Pull-up bar **and** floor space in view.
   - Phone propped steady, upright ❓ (or landscape, §0.2).
5. **Primary button:** **Turn on camera** → browser permission prompt.

### Step B — Camera on, framing check
1. **Camera feed** fills most of the screen (dark `camera` background while loading).
2. **Skeleton overlay** on the body: neutral colour while checking, **green** when framing is OK. (`SkeletonOverlay` exists.)
3. **Status pill** on top of the feed:
   - No one in view: "Step into view"
   - Part of the body cut off: "Move back · whole body in view"
   - Too close: "Move the phone further away"
   - No bar visible: "Hang from the bar · hands and head in view"
   - All good: "✓ Looking good"
4. **Checklist** (ticks fill in as each check passes):
   - ☐ Whole body in view
   - ☐ Bar in view (hang from it for a second)
5. **Front / back camera switch** button.
6. **Sound check** ❓: "Turn your volume up" + a **Test sound** button (rep beep and spoken "push-ups").
7. **Primary button:** **I'm ready** → enabled once all checks pass. ❓ An "Start anyway" link for when the check is wrong.
   - Pressing it starts the workout (`start()`: status `in_progress`, the server sets the start time) → Live.
   - ❓ A 3-2-1 countdown (spoken) before the clock starts, so they can walk to the bar. If so, the server start happens at "Go".

### States
| State | Show |
| --- | --- |
| Permission asked | The browser prompt; behind it, "Allow camera to continue" |
| Permission denied | "Camera is blocked. Allow it in your browser settings, then try again." + **Try again**. Per-browser help ❓ |
| No camera found | "We couldn't find a camera on this device." |
| Camera in use | "Your camera is being used by another app." |
| Loading the pose model | "Getting ready…" (first visit downloads the model: a few MB) |
| Workout already started | Skip to Live |
| Workout already finished or abandoned | Go to its Summary / Dashboard |

---

## 8. Live — `/workouts/[id]/live`

**Status:** Built as a standalone screen at `/` (to be moved here and connected to the server). **Bottom nav:** no. **Screen stays awake.** Must be readable from **3 m**.
**Data:** `useWorkout(id)` → `startedAtMs`, `timeCapSeconds`, `totalReps`, `score`, `reps`. `useCountdown(startedAtMs, timeCapSeconds)` → `secondsLeft`, `isOver`. `nextMovement(totalReps)` → `movement`, `label`, `repsIntoSet`, `repsRemaining`, `round`. `useLogRep(id)` → `logRep({ source, confidence })`. `useVoidRep(id)` → `undoLast()`.

### Layout, top to bottom (portrait)
1. **Top bar** (small, out of the way):
   - **Menu (⋯)** → sheet with: **Finish early**, **Abandon workout** (danger), **Sound on/off**, **Camera on/off** ❓.
   - **Rx / Scaled tag.**
   - **Connection dot** ❓: grey when offline, with "Saving later" text.
2. **Countdown** (very large): `19:42`, plus a thin **time progress bar** (`TimeProgress` exists).
   - Normal: ink.
   - Last minute (≤ 1:00): accent colour; spoken "One minute".
   - Last 10 seconds: danger colour, blinking; spoken "Ten seconds", then a final beep.
3. **Current movement** (very large): "Pull-ups" / "Push-ups" / "Air squats".
4. **Rep counter** (the largest thing on screen): reps done in this set over the target, e.g. **3 / 5**. (`RepCounter` exists.)
5. **Step strip:** the three movements of the round, with the current one highlighted and finished ones ticked. (`StepStrip` exists.)
6. **Score so far:** "Round 4 · 13+8" (round in progress and the score).
7. **Camera feed with skeleton overlay:** fills the background or a large panel ❓.
8. **Hint line** (the next thing to do, from the camera): e.g. "Pull · chin over the bar", "Go down · chest to the floor", "Squat · hips below knees", "Can't see you · step back into frame".
9. **−1 and +1 buttons:** large, at the **left and right screen edges**, away from where the body moves.
   - **+1:** adds a manual rep of the current movement.
   - **−1:** removes the last counted rep (camera or manual). Disabled at 0.

### Feedback for each event
| Event | Visual | Sound |
| --- | --- | --- |
| Rep counted | Green flash around the screen; the number "pops" | Short beep |
| No rep (half rep) | Red flash, plus the reason for 1.5 s: "No rep · go lower", "No rep · keep your body straight", "No rep · chin over the bar", "No rep · straighten your arms at the bottom", "No rep · stand all the way up" | Low buzz |
| Set done → next movement | The movement name changes; the step strip moves | Spoken "Push-ups!" / "Squats!" / "Pull-ups!" |
| Round done | "Round 5" flash | Spoken "Round five" ❓ |
| Manual +1 / −1 | Accent flash | Click |
| Rep refused by the server | Count drops back by one, toast: see §0.6 | — |
| Offline | The connection dot / banner | — |

### Time's up
1. At 0:00 counting stops (the camera stops counting; +1 is disabled).
2. A **"Time!"** overlay: big "Time!", "Final score", the score (e.g. `14+12`).
3. The app finishes the workout (`finish()`), then shows **Review reps** → `/workouts/[id]/review`. ❓ Go there automatically after a few seconds.

### Other states
| State | Show |
| --- | --- |
| Opened after a refresh | Same clock and count, from the server. The camera needs to start again (no new permission prompt on most browsers). |
| Phone turned sideways (if portrait-only) | "Turn your phone upright · CindyTracker works in portrait for now." |
| Camera lost (permission revoked, app switched) | "Camera paused" + **Turn on camera**. The clock keeps running. +1 / −1 still work. |
| Workout not started yet | Go to Setup |
| Workout finished or abandoned | Go to Summary or Dashboard |
| Finish early | Confirm sheet "Finish now? Your score so far is 9+4." → finish → Review |
| Abandon | Confirm sheet "Abandon this workout? It won't count towards your records." (danger) → abandon → Dashboard |

### Test modes
Today's screen has tabs: **Cindy · Pull-ups · Push-ups · Squats**. The movement tabs count one movement with no clock, to try the camera. ❓ Where do they go in v1: a "Practice" link on Setup, a section in Account, or dropped from the user-facing app (kept only for development)?

---

## 9. Review — `/workouts/[id]/review`

**Status:** Placeholder. **Bottom nav:** ❓ (suggest hidden, with a clear **Done** button).
**Data:** `useWorkout(id)` → `reps` (every rep: `movement`, `source` camera/manual, `confidence`, `performedAt`, `voidedAt`, `voidedReason`), `totalReps`, `score`, `startedAt`. `useVoidRep(id)` → `voidRep({ clientEventId, reason: "review" })`.

### Content
1. **Title:** "Check your reps".
2. **Score at the top:** big `14+12`, updating as reps are removed.
3. **Summary line:** "432 reps · 418 by camera · 14 by hand" and "6 low-confidence reps to check" (low = `confidence` under a threshold ❓, e.g. 0.6).
4. **Filter chips:** All · Low confidence · Manual · Removed.
5. **Rep list,** grouped by **round** (header "Round 1 · 1:48") and by movement inside each round:
   - Each row: rep number in the workout (e.g. "#37"), movement icon, time into the workout ("3:41"), source tag (Camera / Hand), and a ⚠ warning for low confidence.
   - **Remove** button per row (or swipe ❓, with a button as well, since swipe alone isn't accessible).
   - Removed reps stay visible, struck through and faded, labelled "Removed" (or "Undone during workout" for live undos). They don't count.
6. **Primary button:** **Done** → Summary.

### Rules to show in the design
- Removing a rep can break the round order (e.g. removing a pull-up in the middle of push-ups). The server refuses that: show "Removing it would break the round order" and keep the rep.
- ❓ Adding a missed rep here isn't supported by the server in v1 (the README mentions "add", the API doesn't). Design it only as a later idea.
- There's no "undo remove" in v1. Use a confirm sheet if removal should feel careful ❓.

### States
- **Zero reps:** "No reps were counted" + **Done**.
- **Workout not finished yet:** go to Live.

---

## 10. Summary — `/workouts/[id]/summary`

**Status:** Placeholder. **Bottom nav:** yes ❓.
**Data:** `useWorkout(id)` → `score`, `totalReps`, `scaling`, `notes`, `startedAt`, `endedAt`, `reps`. `useWorkoutStats()` → `prs` for comparison. `roundSplits()` from `cindy.ts` (built in Phase 5) → seconds per completed round.

### Content
1. **Header:** "Cindy · Rx" (or Scaled) and the date, e.g. "Fri 5 Dec · 6:42 pm".
2. **Score hero:** very large `14+12`, with "14 rounds · 12 reps" under it.
3. **PR badge:**
   - New PR: "🏆 New Rx PR!" (success colour). ❓ A confetti moment.
   - Otherwise: "Your Rx PR is 15+3 · 21 reps more" or "Matched your PR".
   - First attempt: "Your first Rx Cindy!"
4. **Stats row:** total reps (432) · pull-ups / push-ups / squats counted · time (20:00, or "Finished early at 17:05").
5. **Round splits:** a list or small bar chart: "Round 1 · 1:12", "Round 2 · 1:19" …, with the fastest and slowest marked. The last, unfinished round shows its partial reps.
6. **Camera vs. hand:** "418 by camera · 14 by hand · 6 removed".
7. **Note** (if any): "ring rows instead of pull-ups".
8. **Buttons:** **Back to home** (primary) → Dashboard. **Review reps** → Review. ❓ **Share** (an image of the score).

### States
- Abandoned workout: "Abandoned · not counted" instead of the PR badge. ❓ Should abandoned workouts have a summary at all?

---

## 11. History — `/history`

**Status:** Placeholder. **Bottom nav:** yes (History).
**Data:** `useWorkouts()` → every workout (`status`, `scaling`, `score`, `totalReps`, `notes`, `startedAt`, `createdAt`), newest first, up to 100. `useWorkoutStats()` → `prs` (to highlight the best), `trend` (chart).

### Content
1. **Title:** "History".
2. **Filter chips:** All · Rx · Scaled. ❓ "Show abandoned" toggle (hidden by default).
3. **Progress chart** (if it's not on the Dashboard): reps per attempt over time.
4. **List**, grouped by month ("December 2026"):
   - Each row: date, Rx/Scaled tag, score (`14+12`), and a **🏆 PR** badge on the best one in each category.
   - Note preview (one line, muted) if there's a note.
   - Abandoned rows (if shown): faded, labelled "Abandoned".
   - In progress: "In progress" tag + **Resume**.
   - Tap → that workout's Summary.

### States
- **Empty:** "No workouts yet" + **Start Cindy**.
- **Loading / error:** see §0.5.
- ❓ More than 100 workouts needs "Load more" (the API allows up to 200 per request; paging isn't built).

---

## 12. Account — `/account`

**Status:** Placeholder (shows the email and a sign-out button). **Bottom nav:** yes (Account).
**Data:** `useSessionUser()` → `displayName`, `email`, `createdAt`. `useUpdateProfile()` → save the name. Sound setting: kept on this phone (Zustand store), not on the server.

### Content
1. **Title:** "Account".
2. **Profile:**
   - **Name:** text field, up to 40 characters, **Save** button (or save on blur ❓). Empty clears it. Toast: "Name saved".
   - **Email:** shown, not editable in v1.
   - "Member since December 2026".
3. **Workout settings:**
   - **Sound cues:** on/off switch ("Beeps and spoken cues during the workout").
   - ❓ **Countdown before start** (3-2-1) on/off.
   - ❓ **Default scaling** (Rx / Scaled).
4. **Camera tips:** link to a short guide on placement ❓.
5. **Privacy:** "Video never leaves your phone. We store your account, your workouts and each rep's time and movement."
6. **Sign out** button → confirm ❓ → `/login`.
7. ❓ **Delete account** (not built; needs a server endpoint).
8. App version, small and muted.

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
- Needed for Phase 7 (7.7): favicon, Apple touch icon (180 × 180), Android icons (192, 512).

---

## 14. Open decisions (❓ summary)

1. Portrait or landscape live screen (§0.2, Phase 6.5).
2. Where the test modes go (§8).
3. Centre Start button in the bottom nav, or Start on the Dashboard only (§0.4).
4. Bottom nav on Start, Review and Summary (§0.4).
5. A 3-2-1 countdown before the clock starts (§7).
6. Progress chart on the Dashboard or on History (§5, §11).
7. The low-confidence threshold on Review (§9).
8. Confirm before removing a rep on Review, and before signing out (§9, §12).
9. Note field only for Scaled, or always (§6).
10. Summary page for abandoned workouts (§10).
11. "Start anyway" when the framing check fails (§7).
12. Signed-in visitors on the Landing page (§1).
