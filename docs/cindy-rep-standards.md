# CindyTracker — Rep Standards and Detection Thresholds

> TODO: document the standard and the detection rule for each movement. Thresholds in code live in `src/lib/pose/movements.ts`.

## Pull-up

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

## Camera placement

## Confidence and no-rep rules
