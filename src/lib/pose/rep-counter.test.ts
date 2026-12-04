import { describe, expect, it } from "vitest";
import { makePose, pushUpElbows, ramp, type PoseSpec } from "./__fixtures__/synthetic";
import { createPushUpCounter, createRepCounter, type RepCounterEvent } from "./rep-counter";
import { angleDeg } from "./geometry";

const FRAME_MS = 33;

/** Feeds a sequence of poses (or null = nobody in frame) and collects events. */
function run(frames: (PoseSpec | null)[], counter = createPushUpCounter()) {
  const events: RepCounterEvent[] = [];
  frames.forEach((spec, i) => {
    events.push(...counter.push(spec ? makePose(spec) : null, i * FRAME_MS, 1));
  });
  return { events, counter, reps: events.filter((e) => e.type === "RepDetected").length };
}

const elbows = (angles: number[], extra: Omit<PoseSpec, "elbow"> = {}) =>
  angles.map((elbow) => ({ elbow, ...extra }));

describe("synthetic pose builder", () => {
  it("produces the requested elbow and body angles", () => {
    const lm = makePose({ elbow: 90, body: 150 });
    expect(angleDeg(lm[11]!, lm[13]!, lm[15]!)).toBeCloseTo(90, 0);
    expect(angleDeg(lm[11]!, lm[23]!, lm[27]!)).toBeCloseTo(150, 0);
  });
});

describe("push-up counter", () => {
  it("counts one full push-up", () => {
    const { reps, events } = run(elbows(pushUpElbows()));
    expect(reps).toBe(1);
    expect(events).toHaveLength(1);
  });

  it("counts ten push-ups in a row", () => {
    const frames = Array.from({ length: 10 }, () => elbows(pushUpElbows())).flat();
    expect(run(frames).reps).toBe(10);
  });

  it("reports the rep's confidence as the lowest visibility seen", () => {
    const { events } = run(elbows(pushUpElbows(), { visibility: 0.8 }));
    expect(events[0]).toMatchObject({ type: "RepDetected", confidence: 0.8 });
  });

  it("gives a 'go lower' no-rep for a half push-up", () => {
    const { reps, events } = run(elbows(pushUpElbows(115)));
    expect(reps).toBe(0);
    expect(events).toEqual([expect.objectContaining({ type: "NoRep", reason: "go_lower" })]);
  });

  it("gives a 'keep body straight' no-rep when the hips sag", () => {
    const { reps, events } = run(elbows(pushUpElbows(), { body: 140 }));
    expect(reps).toBe(0);
    expect(events).toEqual([expect.objectContaining({ type: "NoRep", reason: "keep_body_straight" })]);
  });

  it("does not double count jitter around the thresholds", () => {
    const aroundBottom = [85, 95, 84, 96, 86, 94];
    const aroundTop = [150, 160, 149, 161, 151, 159];
    const frames = elbows([
      ...Array(6).fill(172),
      ...ramp(172, 78, 10),
      ...Array(4).fill(78),
      ...aroundBottom,
      ...ramp(90, 172, 10),
      ...aroundTop,
      ...Array(6).fill(172),
    ]);
    expect(run(frames).reps).toBe(1);
  });

  it("ignores a single noisy frame at the top (debounce)", () => {
    // Down, one spike to 170°, back down, then a real lockout: one rep, not two.
    const frames = elbows([...Array(6).fill(172), ...ramp(172, 80, 10), 170, ...Array(4).fill(80), ...ramp(80, 172, 10), ...Array(6).fill(172)]);
    expect(run(frames).reps).toBe(1);
  });

  it("counts nothing while standing (arms moving, not in a plank)", () => {
    expect(run(elbows(pushUpElbows(), { standing: true })).reps).toBe(0);
  });

  it("counts nothing when the body is barely visible", () => {
    expect(run(elbows(pushUpElbows(), { visibility: 0.3 })).reps).toBe(0);
  });

  it("must see the top first: starting at the bottom doesn't count", () => {
    const frames = elbows([...Array(6).fill(80), ...ramp(80, 172, 10), ...Array(6).fill(172)]);
    expect(run(frames).reps).toBe(0);
  });

  it("survives a brief dropout but drops the attempt after a long one", () => {
    const down = elbows([...Array(6).fill(172), ...ramp(172, 80, 10), ...Array(4).fill(80)]);
    const up = elbows([...ramp(80, 172, 10), ...Array(6).fill(172)]);
    expect(run([...down, ...Array(5).fill(null), ...up]).reps).toBe(1);
    expect(run([...down, ...Array(40).fill(null), ...up]).reps).toBe(0);
  });

  it("reports hints for the UI", () => {
    const { counter } = run([]);
    expect(counter.snapshot().hint).toBe("cant_see_you");
    run(elbows(Array(6).fill(172), { standing: true }), counter);
    expect(counter.snapshot().hint).toBe("get_in_position");
    run(elbows(Array(6).fill(172)), counter);
    expect(counter.snapshot().hint).toBe("go_down");
  });
});

describe("createRepCounter", () => {
  it("has no detection for pull-ups and squats yet", () => {
    const counter = createRepCounter("squat");
    expect(counter.push(makePose({ elbow: 90 }), 0, 1)).toEqual([]);
    expect(counter.snapshot().hint).toBe("manual");
  });
});
