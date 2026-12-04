# Pose replay fixtures

Recorded landmark sequences used by `rep-counter.test.ts`. One JSON file per recording:

```json
{
  "movement": "push_up",
  "expectedReps": 10,
  "expectedNoReps": 1,
  "fps": 30,
  "frames": [{ "t": 0, "landmarks": [{ "x": 0.5, "y": 0.4, "z": 0, "visibility": 0.98 }] }]
}
```

Landmarks only. Never commit video or images.
