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
- `frames[].t`: milliseconds since the first frame.
- `frames[].landmarks`: the 33 pose landmarks (x, y normalized 0 to 1, z, visibility 0 to 1), rounded to 3 decimals (visibility 2). An empty list means no person was found in that frame; it is kept so replay keeps the gap.
- `frames[].worldLandmarks` (optional): MediaPipe 3D world landmarks in metres. Not used by the counters yet; kept for later analysis.

The schema is `src/validators/pose-recording.validator.ts`; a malformed file fails the replay test.

`synthetic.ts` builds fake bodies for unit tests (`makeRecording` wraps frames into a Recording). `replay.ts` is the harness.

Landmarks only. Never commit video or images.
