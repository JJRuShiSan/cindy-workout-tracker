import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { poseRecordingSchema } from "@/validators/pose-recording.validator";
import { replay } from "./__fixtures__/replay";
import { makeRecording, makePose, makeSquat, pushUpElbows, squatDepths } from "./__fixtures__/synthetic";

const RECORDINGS_DIR = join(import.meta.dirname, "__fixtures__", "recordings");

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
      const { reps, noReps } = replay(recording);
      const slack = recording.strict ? 0 : 1;
      expect(Math.abs(reps - recording.expectedReps), `${file}: got ${reps} reps, expected ${recording.expectedReps}`).toBeLessThanOrEqual(slack);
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

  it("keeps gaps: empty frames replay as nobody in view", () => {
    const frames = [...pushUpElbows().map((elbow) => makePose({ elbow })), null, null];
    expect(replay(makeRecording("push_up", frames, { expectedReps: 1 })).reps).toBe(1);
  });

  it("round-trips through JSON and the file schema", () => {
    const frames = squatDepths().map((depth) => makeSquat({ depth }));
    const json = JSON.parse(JSON.stringify(makeRecording("squat", frames, { expectedReps: 1 })));
    const parsed = poseRecordingSchema.parse(json);
    expect(replay(parsed).reps).toBe(1);
  });
});
