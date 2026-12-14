# Pose replay fixtures

Recorded landmark sequences. Put one JSON file per clip in `recordings/`; `replay.test.ts` replays every one through the rep counter and checks the counts. Record clips with the debug tools (`?debug=1` on the live screen, see `docs/cindy-rep-standards.md`).

```json
{
  "movement": "squat",
  "expectedReps": 10,
  "expectedNoReps": 1,
  "fps": 30,
  "aspectRatio": 0.563,
  "strict": false,
  "view": "side",
  "note": "Phone on the floor, 2 m away",
  "frames": [
    {
      "t": 0,
      "landmarks": [{ "x": 0.5, "y": 0.4, "z": 0, "visibility": 0.98 }],
      "worldLandmarks": [{ "x": 0.01, "y": -0.2, "z": 0.05, "visibility": 0.98 }]
    },
    { "t": 33.3, "landmarks": [] }
  ]
}
```

- `movement`: `pull_up`, `push_up` or `squat`. The counter that is run.
- `expectedReps` / `expectedNoReps`: what a person would count. Replay allows reps within 1 of `expectedReps` (exact if `strict` is true); no-reps must match exactly.
- `fps`: average frame rate (informational; replay uses each frame's `t`).
- `aspectRatio` (optional): video width / height when recorded, used for angles. Replay assumes 9 / 16 when missing.
- `view` (optional): `front`, `side` or `angled`. `note` (optional): free text.
- `knownGap` (optional): `{ "reps": 3, "reason": "..." }`. The counter is known not to reach `expectedReps` on this clip (say why). Replay then expects exactly `reps` instead, so both an improvement and a regression show up; update or remove it when the counter changes.
- `frames[].t`: milliseconds since the first frame.
- `frames[].landmarks`: the 33 pose landmarks (x, y normalized 0 to 1, z, visibility 0 to 1), rounded to 3 decimals (visibility 2). An empty list means no person was found in that frame; it is kept so replay keeps the gap.
- `frames[].worldLandmarks` (optional): MediaPipe 3D world landmarks in metres. Not used by the counters yet; kept for later analysis. Files committed to `recordings/` leave it out (it triples the size), and set `z` to 0: the counters use x, y and visibility only.

Replay counts `lost_you` no-reps ("stay in view") apart: clips begin and end with the person walking in and out of view, and tracking can drop while getting into position, so `expectedNoReps` is compared against the other no-rep reasons only. Events do not say whether a rep was in progress, so instead each clip may have at most 2 `lost_you` events; more than that fails (a counter dropping reps mid-set would show up as more). Pull-up clips cover regular, closed (narrow) grip, chin-up, facing away from the camera, feet off the floor, a failed-pull clip and a no-bar clip (both must give 0 reps); each clip's `note` says what was done, and closed grip and facing away are supported only as far as those clips prove (see `knownGap` in the files that don't match). `expectedNoReps` on the pull-up clips `1453-failed` (3), `1453-nobar` (2), `1445` (1), `1446` (1) and `1454` (2) is a regression pin of what the counter emits today, not independently verified ground truth. For the no-bar clip the app would tell a person without a bar "chin over the bar" (misleading feedback; known). Committed clips have long runs of empty frames trimmed, keeping about 1.5 s around the person.

The schema is `src/validators/pose-recording.validator.ts`; a malformed file fails the replay test.

`synthetic.ts` builds fake bodies for unit tests (`makeRecording` wraps frames into a Recording). `replay.ts` is the harness.

Landmarks only. Never commit video or images.
