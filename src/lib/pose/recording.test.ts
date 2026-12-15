import { describe, expect, it } from "vitest";
import { poseRecordingSchema } from "@/validators/pose-recording.validator";
import type { Landmark } from "./geometry";
import { createRecorder } from "./recording";

const lm = (x: number, visibility?: number): Landmark => ({ x, y: 0.123456, z: -0.98765, visibility });

describe("createRecorder", () => {
  it("rounds numbers to 3 decimals and visibility to 2", () => {
    const rec = createRecorder();
    rec.push([lm(0.123456, 0.987654)], 1000);
    const [frame] = rec.toRecording({ movement: "squat", expectedReps: 0 }).frames;
    expect(frame!.landmarks[0]).toEqual({ x: 0.123, y: 0.123, z: -0.988, visibility: 0.99 });
  });

  it("times frames from the first one", () => {
    const rec = createRecorder();
    rec.push([lm(0.5, 1)], 5000);
    rec.push([lm(0.5, 1)], 5033.3333);
    rec.push([lm(0.5, 1)], 5100);
    expect(rec.toRecording({ movement: "squat", expectedReps: 0 }).frames.map((f) => f.t)).toEqual([0, 33.3, 100]);
    expect(rec.durationMs).toBe(100);
  });

  it("keeps null frames as empty landmark lists", () => {
    const rec = createRecorder();
    rec.push([lm(0.5, 1)], 0);
    rec.push(null, 33);
    const { frames } = rec.toRecording({ movement: "squat", expectedReps: 0 });
    expect(frames).toHaveLength(2);
    expect(frames[1]!.landmarks).toEqual([]);
  });

  it("stops accepting frames past the cap", () => {
    const rec = createRecorder({ maxMs: 100 });
    for (let t = 0; t <= 300; t += 50) rec.push([lm(0.5, 1)], t);
    expect(rec.frameCount).toBe(3);
    expect(rec.full).toBe(true);
    rec.push([lm(0.5, 1)], 60);
    expect(rec.frameCount).toBe(3);
  });

  it("stores world landmarks only when given", () => {
    const rec = createRecorder();
    rec.push([lm(0.5, 1)], 0, [lm(0.1, 0.9)]);
    rec.push([lm(0.5, 1)], 33);
    const { frames } = rec.toRecording({ movement: "squat", expectedReps: 0 });
    expect(frames[0]!.worldLandmarks).toHaveLength(1);
    expect(frames[1]!.worldLandmarks).toBeUndefined();
  });

  it("writes metadata and an fps that matches the frame times, and passes the file schema", () => {
    const rec = createRecorder();
    const body = Array.from({ length: 33 }, () => lm(0.5, 1));
    for (let i = 0; i < 31; i++) rec.push(body, 1000 + (i * 1000) / 30);
    const recording = rec.toRecording({
      movement: "pull_up",
      expectedReps: 2,
      view: "front",
      note: "bar at home",
      aspectRatio: 0.5625,
    });
    expect(recording).toMatchObject({ movement: "pull_up", expectedReps: 2, expectedNoReps: 0, fps: 30, view: "front", aspectRatio: 0.563 });
    expect(poseRecordingSchema.safeParse(recording).success).toBe(true);
  });

  it("reset empties it so it can record again", () => {
    const rec = createRecorder({ maxMs: 10 });
    rec.push([lm(0.5, 1)], 0);
    rec.push([lm(0.5, 1)], 50);
    rec.reset();
    expect(rec.frameCount).toBe(0);
    expect(rec.full).toBe(false);
    rec.push([lm(0.5, 1)], 9000);
    expect(rec.toRecording({ movement: "squat", expectedReps: 0 }).frames[0]!.t).toBe(0);
  });
});

describe("poseRecordingSchema", () => {
  const ok = { movement: "squat", expectedReps: 1, expectedNoReps: 0, fps: 30, frames: [{ t: 0, landmarks: [] }] };

  it("accepts 33 landmarks", () => {
    const full = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 1 }));
    expect(poseRecordingSchema.safeParse({ ...ok, frames: [{ t: 0, landmarks: full, worldLandmarks: full }] }).success).toBe(true);
  });

  it("accepts a minimal file", () => {
    expect(poseRecordingSchema.safeParse(ok).success).toBe(true);
  });

  it.each([
    ["unknown movement", { ...ok, movement: "burpee" }],
    ["negative reps", { ...ok, expectedReps: -1 }],
    ["no frames", { ...ok, frames: [] }],
    ["time going backwards", { ...ok, frames: [{ t: 10, landmarks: [] }, { t: 5, landmarks: [] }] }],
    ["visibility out of range", { ...ok, frames: [{ t: 0, landmarks: [{ x: 0, y: 0, z: 0, visibility: 2 }] }] }],
    ["a partial landmark list", { ...ok, frames: [{ t: 0, landmarks: [{ x: 0, y: 0, z: 0, visibility: 1 }] }] }],
    ["extra field", { ...ok, video: "x.mp4" }],
  ])("rejects %s", (_name, file) => {
    expect(poseRecordingSchema.safeParse(file).success).toBe(false);
  });
});
