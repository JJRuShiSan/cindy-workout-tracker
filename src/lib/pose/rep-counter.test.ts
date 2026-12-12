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

describe("push-up counter: both sides in view", () => {
  /** Five push-ups; left/right visibility 0.96 vs 0.90, swapping every `n` frames. */
  const flipping = (n: number) =>
    Array.from({ length: 5 }, () => pushUpElbows())
      .flat()
      .map((elbow, i) => {
        const leftBetter = Math.floor(i / n) % 2 === 0;
        return { elbow, visibility: leftBetter ? 0.96 : 0.9, otherSideVisibility: leftBetter ? 0.9 : 0.96 };
      });

  it.each([14, 50])("counts all 5 push-ups when the better side flips every %i frames", (n) => {
    const { reps, events } = run(flipping(n));
    expect(reps).toBe(5);
    expect(events).toHaveLength(5);
  });

  it("switches to the other side when the tracked one drops out of view mid-rep, keeping the rep", () => {
    const frames = pushUpElbows().map((elbow, i) =>
      // Halfway down, the left side goes out of view; the right side is clear.
      i < 12 ? { elbow, visibility: 0.95, otherSideVisibility: 0.85 } : { elbow, visibility: 0.3, otherSideVisibility: 0.85 },
    );
    const { reps, events } = run(frames);
    expect(reps).toBe(1);
    expect(events).toHaveLength(1);
  });

  it("reads only the tracked side when the two sides read different angles", () => {
    // Left (tracked) does a full push-up; the right side reads locked-out arms throughout.
    const leftMoves = pushUpElbows().map((elbow) => ({ elbow, visibility: 0.96, otherSideVisibility: 0.9, otherSideElbow: 172 }));
    expect(run(leftMoves).reps).toBe(1);
    // And the other way round: left (tracked) stays locked out while the right reads a push-up.
    const rightMoves = pushUpElbows().map((elbow) => ({ elbow: 172, visibility: 0.96, otherSideVisibility: 0.9, otherSideElbow: elbow }));
    expect(run(rightMoves).events).toEqual([]);
  });

  it("doesn't blend the old side into the smoothing when it switches on a frame with no usable body", () => {
    // Left reads 160°, right 100°. Left is tracked first (0.9 vs 0.8)…
    const leftFirst = { elbow: 160, otherSideElbow: 100, visibility: 0.9, otherSideVisibility: 0.8 };
    // …then the right is clearly more visible (0.8 vs 0.6).
    const rightBetter = { ...leftFirst, visibility: 0.6 };
    const frames: (PoseSpec | null)[] = [
      ...Array(5).fill(leftFirst),
      ...Array(10).fill(rightBetter),
      // 330 ms after the right became better, the switch lands on a frame where
      // neither side is usable (both < 0.5).
      { ...rightBetter, visibility: 0.3, otherSideVisibility: 0.45 },
      rightBetter,
    ];
    const { counter } = run(frames.slice(0, 15));
    expect(counter.snapshot().elbowAngle).toBe(160); // still on the left before the switch
    expect(run(frames).counter.snapshot().elbowAngle).toBe(100);
  });
});

describe("push-up counter: losing the body", () => {
  const down = elbows([...Array(6).fill(172), ...ramp(172, 80, 10), ...Array(4).fill(80)]);
  const up = elbows([...ramp(80, 172, 10), ...Array(6).fill(172)]);

  it("tells the athlete when a rep in progress is dropped because the body was lost", () => {
    const { reps, events } = run([...down, ...Array(40).fill(null), ...up]);
    expect(reps).toBe(0);
    expect(events).toEqual([expect.objectContaining({ type: "NoRep", movement: "push_up", reason: "lost_you" })]);
  });

  it("drops the rep after a long gap with no frames at all (tab in the background)", () => {
    // At the bottom, then nothing for 10 s, then the lockout: not a rep.
    const counter = createPushUpCounter();
    const events: RepCounterEvent[] = [];
    down.forEach((spec, i) => events.push(...counter.push(makePose(spec), i * FRAME_MS, 1)));
    const resumeMs = down.length * FRAME_MS + 10_000;
    up.forEach((spec, i) => events.push(...counter.push(makePose(spec), resumeMs + i * FRAME_MS, 1)));
    expect(events).toEqual([expect.objectContaining({ type: "NoRep", reason: "lost_you", at: resumeMs })]);
  });

  it("says nothing when the body is lost at the top between reps", () => {
    const { events } = run([...elbows(pushUpElbows()), ...Array(40).fill(null)]);
    expect(events.map((e) => e.type)).toEqual(["RepDetected"]);
  });
});

describe("createRepCounter", () => {
  it("has detection for every Cindy movement", () => {
    for (const movement of ["pull_up", "push_up", "squat"] as const) {
      expect(createRepCounter(movement).snapshot().hint).not.toBe("manual");
    }
  });
});
