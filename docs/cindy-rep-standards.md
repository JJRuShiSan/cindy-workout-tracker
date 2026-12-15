# CindyTracker — Rep Standards and Detection Thresholds

> TODO: document the standard and the detection rule for each movement. Thresholds in code live in `src/lib/pose/movements.ts`.

## Pull-up

**Standard:** from a hang with straight arms, pull until the chin clears the bar, then lower back to straight arms before the next rep. Kipping is allowed.

**Camera:** front or side, 2–3 m away, with the bar, hands, head and arms in frame. Legs are not needed.

**Detection** (`src/lib/pose/rep-counter.ts`, thresholds in `src/lib/pose/movements.ts` → `PULL_UP`):

| Check | Measured as | Threshold |
|---|---|---|
| On the bar (to start) | hands (wrists) above the shoulders | ≥ 1 upper-arm length above (a straight-arm hang is ~2; hands at head height are ~0.5–1) |
| Full hang | elbow angle, averaged over the visible arms | ≥ 150°, or ≥ 115° with the hands ≥ 1.25 upper arms above the shoulders and the shoulders no more than 0.2 upper arms above where they were at the hang (from behind or at an angle the elbow reads 20–30° too bent) |
| Pull started | elbow angle, not counting as a hang, held 60 ms | < 130° |
| Chin over the bar | head height (mean of eyes and ears seen, else nose) above the higher hand, in upper-arm lengths ("Chin" in the test readout) | > -0.45; > 0 when no hang with straight arms was seen before the pull |
| Real pull | shoulders rose since the hang, both in the frame and towards the hands (the smaller) | ≥ 0.75 upper-arm lengths |
| Still on the bar | hands sank below where they were at the hang | ≤ 0.5 upper-arm lengths |
| Came down | head below the chin-over line (-0.45) by | > 0.15 upper-arm lengths, i.e. below -0.6 (the "straighten your arms at the bottom" no-rep used to trigger at about -0.15, so it is now much harder to trigger) |
| Trusted frame | visibility of the nose and at least one full arm | ≥ 0.5 |

- The bar is taken to be at the height of the hands, so no bar detection is needed. The hands (wrists) grip the bar from underneath, so a chin that clears the real bar still reads a little under 0: on real clips a hang reads about -1.3, a half pull about -0.9 and the top of a real pull -0.3 to 0, which is why the line is -0.45 and not 0.
- **Not final.** The -0.45 chin line sits about 0.45 upper-arm lengths below the wrist line. It was calibrated on one person's reps in a handful of clips (front, and angled from behind and from the front). It needs more clips (other people, side view, other bars) and the owner's sign-off before it is treated as the standard.
- Both hands grip one bar, so the higher hand sets the bar height (one hand is often lost behind the head at the top of a pull and reads far too low), and the bar height only ever moves up once known. The reference "hang" stops following the shoulders once they start to rise.
- **Closed grip and facing away** are supported only as far as the recorded clips prove. Facing away, the regular-grip clip counts 5 of 5. Closed grip counts 2 of 3 (front), 2 of 3 (behind, the third pull never gets the head close to the hands) and 4 of 5 (angled front); all three are tracked as known gaps in their clip files. From a bent-arm hang (elbow never reads straight) the top must be clearer (head at or above the hands), so a short pull from a bent hang is not counted.
- **Cost of the soft hang:** accepting an elbow of 115° or more as a hang lets a rep start about 0.3 upper-arm lengths (about 8 cm) short of fully straight, in every view (not only from behind), and the hang reference can ratchet up by up to 0.2 upper arms per rep.
- **Known limit:** a "failed" pull whose head peaks at about -0.15 to -0.2 cannot be told apart from some real closed-grip reps by head height alone; the failed-pull clip gives 0 reps only because it starts from a bent-arm hang. More clips and the owner's sign-off are needed before this is final.
- **Every pull-up number rests on one person, one phone and one session** (the clips recorded about 14:14 to 14:54). Constants within about 0.05 to 0.1 of changing a clip result: `hangReachMin` 1.25, `chinOverBarMargin` -0.45, `chinOverBarSoftMargin` (anything from -0.15 to +0.1 gave the same results; it is 0), `hangRefRiseMax` 0.02, `noRepRiseMin` 0.3, `pullRiseMin` 0.75 (works from about 0.7 to 0.78; a rep in the closed-grip angled clip drops out from about 0.8), `hangElbowSoftMin` 115. Treat them as provisional until other people, phones and bars are recorded.
- The `expectedNoReps` values on the failed-pull, no-bar, 1445, 1446 and 1454 clips are a regression pin of what the counter emits today, not independently verified ground truth. For the no-bar clip the app would tell a person without a bar "chin over the bar", which is misleading feedback (known).
- A new, higher bar reading replaces the stored one only after it has held for 60 ms, so a one-frame spike of the wrists can't raise the bar and make the real hands look dropped.
- A pull only starts once the elbows have been under 130° for 60 ms, so a one-frame glitch in the elbow reading can't start (or fail) a rep.
- Heights are measured in upper-arm lengths, so the rule works at any distance from the camera. The upper arm is measured in 2D, so an arm pointed at the camera looks short; the length used is never less than 0.6 × the shoulder width or 0.5 × the shoulder-to-hip length, neither of which shrinks that way.
- The rep counts the moment the chin clears the bar *and* the shoulders have risen (held for 60 ms). Lowering the arms until the nose is above the hands is not a pull-up: the shoulders don't rise. The next rep needs a full hang first.
- No-reps: **chin over the bar** (pulled past 130° but dropped back to a hang without the chin clearing), **straighten your arms at the bottom** (dropped partway, then pulled the chin over again without a full hang).
- The bar doesn't move: if the hands sink more than 0.5 upper-arm lengths below where they were at the hang (let go, or no bar at all), the attempt is dropped.
- Tune with the "Pull-ups" test mode, which shows the live elbow angle and Chin value.

## Push-up

**Standard:** from a straight-arm plank, lower until the elbows bend to 90° or less, then press back to locked-out arms, keeping the body in a straight line throughout.

**Camera:** front, side or angled, at floor level, 2–3 m away. The whole body does **not** need to be in frame: only the shoulders, elbows and wrists of one arm are required. Feet out of frame, or loose clothing that makes the legs unreadable, don't stop a rep from counting.

**Detection** (`src/lib/pose/rep-counter.ts`, thresholds in `src/lib/pose/movements.ts` → `PUSH_UP`):

| Check | Measured as | Threshold |
|---|---|---|
| Hands down (plank-like) | wrist no more than this far above the shoulder, in arm lengths (shoulder→elbow→wrist) | ≤ 0.25; failing for 400 ms cancels an attempt |
| Bottom reached | elbow angle (shoulder–elbow–wrist), **or** the shoulder dropped to this fraction of its lockout height above the hands | ≤ 90°, or ≤ 0.5 |
| Locked out | elbow angle | ≥ 150° |
| Descent started | elbow angle | < 140° |
| Hands stay planted | wrist movement vs shoulder movement from the lockout, at the deepest point | wrist ≤ 0.5 × shoulder; shoulder moved ≥ 0.3 arm length |
| Body straight (only when trusted) | shoulder–hip–ankle angle, lowest during the rep, below the limit for 200 ms | ≥ 160° |
| Trusted frame | lowest visibility of shoulder, elbow, wrist | ≥ 0.5 |

- Hips, knees and ankles are never required. The body line is judged only when shoulder, hip and ankle are all clearly seen **and** agree with a side-on plank (shoulder→ankle line within 35° of horizontal, ankle further out than the hip). If not (feet out of frame, loose clothing read as legs, front view) it is skipped, never failed. A single stray ankle reading can't fail a rep (the sag must last 200 ms).
- The elbow angle in 2D reads too open when the arms point at the camera (front or angled view), so the bottom also counts by height: shoulders down to half of their lockout height above the hands. Side-on, that is the same as an elbow at 90°.
- Fake-rep guard: hands must stay planted while the shoulders move toward them. Standing arm curls, waving, or anything where the hands move more than half as far as the shoulders, never count (and give no no-rep).
- A "go lower" no-rep needs the shoulders to have sunk at least 10% of their height above the hands with the hands planted: an elbow wobble at the top is not an attempt.
- Uses the arm the camera sees better, and keeps it: it only switches when the other side is clearly (0.15) more visible for 300 ms, or the current side drops out of view. Switching sides never restarts the rep.
- A state change must hold for 60 ms (debounce), timed from the frame timestamps. Angles and positions are smoothed with a 50 ms time constant (same in real time at any frame rate).
- Counting starts only after a locked-out arm with the hands down is seen.
- No-reps: **go lower** (descended past 140° but never reached the bottom), **keep your body straight** (body line dipped below 160° while it could be trusted).
- Losing sight of the arm for more than 500 ms (including a gap with no frames at all, e.g. the app in the background) drops the attempt; shorter dropouts are bridged. A dropped attempt shows **No rep · stay in view** (`lost_you`). The same applies to pull-ups and squats.
- **Known limits of arms-only counting:** wall, table and incline push-ups, and hands-on-knees leans, can count, because only the arms are checked. In front and angled views the body-straight check is skipped (the line can't be trusted), so piked hips and knee push-ups are not caught there. A standing person with arms at their sides satisfies the lockout but nothing else: the hands-planted and shoulder-travel checks stop it.
- **Known gap, side view:** the recorded side-on clip counts 3 of 5 reps. The near wrist drops out of view for two reps and the far arm is seen poorly. It is tracked in that clip's `knownGap`.
- **Follow-up (not done in this branch):** the start-screen framing text and pills ("whole body in view") and README lines still describe push-ups as needing the whole body. That is out of date; the framing code and start screen are to be updated separately.
- Tune with the "Push-up test" mode, which shows the live elbow angle and the body angle ("not used" when the body line can't be trusted).

## Air squat

**Standard:** from standing tall, squat until the hip crease is below the top of the knee, then stand back up with hips and knees fully extended.

**Camera:** side-on, 2–3 m away, with shoulders, hips, knees and ankles in frame.

**Detection** (`src/lib/pose/rep-counter.ts`, thresholds in `src/lib/pose/movements.ts` → `SQUAT`):

| Check | Measured as | Threshold |
|---|---|---|
| Upright | tilt of shoulder→ankle line from horizontal | ≥ 45° |
| Standing tall | hip angle (shoulder–hip–knee) and knee angle (hip–knee–ankle) | hip ≥ 165° and knee ≥ 160° |
| Squat started | knee angle | < 140° |
| Deep enough | hip below the knee, in thigh lengths ("Depth" in the test readout) | > 0 |
| Came up | hip above the knee by | > 0.3 thigh lengths |
| Trusted frame | lowest visibility of shoulder, hip, knee, ankle | ≥ 0.5 |

- The hip landmark is the joint centre, a little above the hip crease, so "hip centre below knee centre" is a fair stand-in for the standard.
- Depth is measured in thigh lengths, so it works at any distance from the camera.
- The rep counts when you stand back up fully (held for 60 ms). Squats use lighter smoothing (30 ms) than the other movements, so the brief moments at the bottom and the top of a brisk squat aren't smoothed away, even at 12 fps.
- Side choice and losing the body work as for push-ups (including **No rep · stay in view**).
- No-reps: **go lower** (squatted past 140° knee bend but stood up before the hip passed the knee), **stand all the way up** (rose partway, then went below the knee again without standing tall).
- Lying or kneeling down (not upright) drops the attempt.
- Tune with the "Squats" test mode, which shows the live Hip, Knee and Depth values.

## Camera placement

## Confidence and no-rep rules

## Recording test clips (debug mode)

To measure detection on real bodies, record landmark clips on a phone and replay them in tests. Landmarks only: no video or images are ever recorded or stored.

1. Start a Cindy workout and open its live screen with `?debug=1` added to the address (`/workouts/<id>/live?debug=1`). The page is reached from `/start`; add `?debug=1` to the address once the live screen is up (a reload keeps you on the same workout).
2. Detection runs once the clock is going. The panel at the top shows the live readout and a "Waiting: ..." line naming the first check holding the count back (for example "hip hasn't dropped far enough").
3. Tap **Debug** to open the tools. Pick **Record as** (the movement the counter should run, which also stops any rep from being logged to the workout), the **View** (front, side, angled), how many reps and no-reps you really did, and a note (phone position, distance, clothing).
4. Tap **Record**, do the reps, tap **Stop** (it also stops by itself after 60 s).
5. Tap **Download**, or **Share** where the phone supports it, and move the `.json` file to `src/lib/pose/__fixtures__/recordings/`.
6. Run `npx vitest run src/lib/pose/replay.test.ts`. Every recording is checked against its expected counts (reps within 1, no-reps exact; add `"strict": true` to the file to require exact reps).

The Download and Share buttons in debug mode are the one sanctioned way landmarks leave the device, and only by the user's explicit action. Without `?debug=1` none of this is loaded or shown. The file format is in `src/lib/pose/__fixtures__/README.md`.
