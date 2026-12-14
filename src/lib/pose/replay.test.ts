import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { poseRecordingSchema } from "@/validators/pose-recording.validator";
import { replay } from "./__fixtures__/replay";
import { makeHang, makeRecording, makePose, makeSquat, pullUpElbows, pushUpElbows, squatDepths } from "./__fixtures__/synthetic";

const RECORDINGS_DIR = join(import.meta.dirname, "__fixtures__", "recordings");

/** Most "lost_you" events a clip may produce (walking in, walking out). */
const MAX_LOST_YOU = 2;

const files = (() => {
  try {
    return readdirSync(RECORDINGS_DIR).filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
})();

describe("recorded clips", () => {
  // One test over the whole folder, so an empty folder still passes.
  it(`replays every recording in recordings/ to its expected counts (${files.length} found)`, () => {
    for (const file of files) {
      const parsed = poseRecordingSchema.safeParse(JSON.parse(readFileSync(join(RECORDINGS_DIR, file), "utf8")));
      if (!parsed.success) throw new Error(`${file} is malformed: ${parsed.error.message}`);
      const recording = parsed.data;
      const { reps, events } = replay(recording);
      // "lost_you" says the body left the view. Clips begin and end with the person walking in and out
      // of frame, and a few also lose tracking while the person gets into position, so a small number
      // is expected and they are not counted against expectedNoReps. The events carry no "was a rep in
      // progress" flag, so a cap stands in for it: a counter that drops reps mid-set shows up as more.
      const lostYou = events.filter((e) => e.type === "NoRep" && e.reason === "lost_you").length;
      // expectedNoReps on the pull-up clips 1453-failed (3), 1453-nobar (2), 1445 (1), 1446 (1) and 1454 (2)
      // is a regression pin of what the counter emits today, not independently verified ground truth
      // (see __fixtures__/README.md). For the no-bar clip the app would tell someone without a bar
      // "chin over the bar", which is misleading feedback (known).
      const noReps = events.filter((e) => e.type === "NoRep" && e.reason !== "lost_you").length;
      expect(lostYou, `${file}: got ${lostYou} lost_you events, at most ${MAX_LOST_YOU} allowed`).toBeLessThanOrEqual(MAX_LOST_YOU);
      if (recording.knownGap) {
        expect(reps, `${file}: known gap (${recording.knownGap.reason}); got ${reps} reps, expected ${recording.knownGap.reps}`).toBe(
          recording.knownGap.reps,
        );
      } else {
        const slack = recording.strict ? 0 : 1;
        expect(Math.abs(reps - recording.expectedReps), `${file}: got ${reps} reps, expected ${recording.expectedReps}`).toBeLessThanOrEqual(slack);
      }
      expect(noReps, `${file}: got ${noReps} no-reps, expected ${recording.expectedNoReps}`).toBe(recording.expectedNoReps);
    }
  });
});

describe("replay harness (synthetic recordings)", () => {
  it("counts squats from a recording", () => {
    const frames = [...squatDepths(), ...squatDepths(), ...squatDepths()].map((depth) => makeSquat({ depth }));
    expect(replay(makeRecording("squat", frames, { expectedReps: 3 }))).toMatchObject({ reps: 3, noReps: 0 });
  });

  it("counts a no-rep separately", () => {
    const frames = [...squatDepths(1), ...squatDepths(0.6)].map((depth) => makeSquat({ depth }));
    expect(replay(makeRecording("squat", frames, { expectedReps: 1, expectedNoReps: 1 }))).toMatchObject({ reps: 1, noReps: 1 });
  });

  it("counts synthetic pull-ups at 12 fps through the replay harness", () => {
    const frames = [...pullUpElbows(45, 170, 6), ...pullUpElbows(45, 170, 6), ...pullUpElbows(45, 170, 6)].map((elbow) => makeHang({ elbow }));
    const recording = makeRecording("pull_up", frames, { expectedReps: 3, fps: 12, aspectRatio: 1, strict: true });
    expect(replay(recording)).toMatchObject({ reps: 3, noReps: 0 });
  });

  it("keeps gaps: empty frames replay as nobody in view", () => {
    const frames = [...pushUpElbows().map((elbow) => makePose({ elbow })), null, null];
    expect(replay(makeRecording("push_up", frames, { expectedReps: 1, aspectRatio: 1 })).reps).toBe(1);
  });

  it("round-trips through JSON and the file schema", () => {
    const frames = squatDepths().map((depth) => makeSquat({ depth }));
    const json = JSON.parse(JSON.stringify(makeRecording("squat", frames, { expectedReps: 1 })));
    const parsed = poseRecordingSchema.parse(json);
    expect(replay(parsed).reps).toBe(1);
  });
});
