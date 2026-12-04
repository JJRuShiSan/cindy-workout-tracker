# CindyTracker — Rep Standards and Detection Thresholds

> TODO: document the standard and the detection rule for each movement. Thresholds in code live in `src/lib/pose/movements.ts`.

## Pull-up

**Standard:** from a hang with straight arms, pull until the chin clears the bar, then lower back to straight arms before the next rep. Kipping is allowed.

**Camera:** front or side, 2–3 m away, with the bar, hands, head and arms in frame. Legs are not needed.

**Detection** (`src/lib/pose/rep-counter.ts`, thresholds in `src/lib/pose/movements.ts` → `PULL_UP`):

| Check | Measured as | Threshold |
|---|---|---|
| On the bar | hands (wrists) above the shoulders | wrist y < shoulder y + 0.5 upper-arm lengths |
| Full hang | elbow angle, averaged over the visible arms | ≥ 150° |
| Pull started | elbow angle | < 130° |
| Chin over the bar | nose height above the hands, in upper-arm lengths ("Chin" in the test readout) | > 0 |
| Came down | nose below the hands by | > 0.3 upper-arm lengths |
| Trusted frame | visibility of the nose and at least one full arm | ≥ 0.5 |

- The bar is taken to be at the height of the hands, so no bar detection is needed.
- Heights are measured in upper-arm lengths, so the rule works at any distance from the camera.
- The rep counts the moment the chin clears the bar (3 frames). The next rep needs a full hang first.
- No-reps: **chin over the bar** (pulled past 130° but dropped back to a hang without the chin clearing), **straighten your arms at the bottom** (dropped partway, then pulled the chin over again without a full hang).
- Letting go of the bar (hands below the shoulders) drops the attempt.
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

- Uses the body side the camera sees better.
- A state change must hold for 3 frames in a row (debounce). Angles are smoothed with an EMA (α = 0.5).
- Counting starts only after a locked-out plank is seen.
- No-reps: **go lower** (descended past 140° but never reached 90°), **keep your body straight** (body line dipped below 160°).
- Losing sight of the body for 15+ frames drops the attempt; shorter dropouts are bridged.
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
- The rep counts when you stand back up fully (3 frames).
- No-reps: **go lower** (squatted past 140° knee bend but stood up before the hip passed the knee), **stand all the way up** (rose partway, then went below the knee again without standing tall).
- Lying or kneeling down (not upright) drops the attempt.
- Tune with the "Squats" test mode, which shows the live Hip, Knee and Depth values.

## Camera placement

## Confidence and no-rep rules
