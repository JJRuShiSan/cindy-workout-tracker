# CindyTracker — Rep Standards and Detection Thresholds

> TODO: document the standard and the detection rule for each movement. Thresholds in code live in `src/lib/pose/movements.ts`.

## Pull-up

**Standard:** from a hang with straight arms, pull until the chin clears the bar, then lower back to straight arms before the next rep. Kipping is allowed.

**Camera:** front or side, 2–3 m away, with the bar, hands, head and arms in frame. Legs are not needed.

**Detection** (`src/lib/pose/rep-counter.ts`, thresholds in `src/lib/pose/movements.ts` → `PULL_UP`):

| Check | Measured as | Threshold |
|---|---|---|
| On the bar (to start) | hands (wrists) above the shoulders | ≥ 1 upper-arm length above (a straight-arm hang is ~2; hands at head height are ~0.5–1) |
| Full hang | elbow angle, averaged over the visible arms | ≥ 150° |
| Pull started | elbow angle | < 130° |
| Chin over the bar | nose height above the hands, in upper-arm lengths ("Chin" in the test readout) | > 0 |
| Real pull | shoulders rose since the hang, both in the frame and towards the hands (the smaller) | ≥ 0.75 upper-arm lengths |
| Still on the bar | hands sank below where they were at the hang | ≤ 0.5 upper-arm lengths |
| Came down | nose below the hands by | > 0.3 upper-arm lengths |
| Trusted frame | visibility of the nose and at least one full arm | ≥ 0.5 |

- The bar is taken to be at the height of the hands, so no bar detection is needed.
- Heights are measured in upper-arm lengths, so the rule works at any distance from the camera. The upper arm is measured in 2D, so an arm pointed at the camera looks short; the length used is never less than 0.6 × the shoulder width or 0.5 × the shoulder-to-hip length, neither of which shrinks that way.
- The rep counts the moment the chin clears the bar *and* the shoulders have risen (held for 60 ms). Lowering the arms until the nose is above the hands is not a pull-up: the shoulders don't rise. The next rep needs a full hang first.
- No-reps: **chin over the bar** (pulled past 130° but dropped back to a hang without the chin clearing), **straighten your arms at the bottom** (dropped partway, then pulled the chin over again without a full hang).
- The bar doesn't move: if the hands sink more than 0.5 upper-arm lengths below where they were at the hang (let go, or no bar at all), the attempt is dropped.
- Tune with the "Pull-ups" test mode, which shows the live elbow angle and Chin value.

## Push-up

**Standard:** from a straight-arm plank, lower until the elbows bend to 90° or less, then press back to locked-out arms, keeping the body in a straight line throughout.

**Camera:** side-on, at floor level, 2–3 m away, whole body in frame.

**Detection** (`src/lib/pose/rep-counter.ts`, thresholds in `src/lib/pose/movements.ts` → `PUSH_UP`):

| Check | Measured as | Threshold |
|---|---|---|
| In a plank | tilt of shoulder→ankle line from horizontal | ≤ 35° |
| Bottom reached | elbow angle (shoulder–elbow–wrist) | ≤ 90° |
| Locked out | elbow angle | ≥ 155° |
| Descent started | elbow angle | < 140° |
| Body straight | shoulder–hip–ankle angle, lowest during the rep | ≥ 160° |
| Trusted frame | lowest visibility of shoulder, elbow, wrist, hip, ankle | ≥ 0.5 |

- Uses the body side the camera sees better, and keeps it: it only switches when the other side is clearly (0.15) more visible for 300 ms, or the current side drops out of view. Switching sides never restarts the rep.
- A state change must hold for 60 ms (debounce), timed from the frame timestamps: three frames at 30 fps, two at 12–15 fps. A single noisy frame can never change the state. Angles are smoothed with a 50 ms time constant (same in real time at any frame rate).
- Counting starts only after a locked-out plank is seen.
- No-reps: **go lower** (descended past 140° but never reached 90°), **keep your body straight** (body line dipped below 160°).
- Losing sight of the body for more than 500 ms (including a gap with no frames at all, e.g. the app in the background) drops the attempt; shorter dropouts are bridged. A dropped attempt shows **No rep · stay in view** (`lost_you`). The same applies to pull-ups and squats.
- Tune with the "Push-up test" mode, which shows live elbow and body angles.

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
