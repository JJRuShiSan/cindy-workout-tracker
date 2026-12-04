import { describe, expect, it } from "vitest";
import { makeSquat, ramp, squatDepths, type SquatSpec } from "./__fixtures__/synthetic";
import { angleDeg } from "./geometry";
import { createSquatCounter, type RepCounterEvent } from "./rep-counter";

const FRAME_MS = 33;

function run(frames: (SquatSpec | null)[], counter = createSquatCounter()) {
  const events: RepCounterEvent[] = [];
  frames.forEach((spec, i) => {
    events.push(...counter.push(spec ? makeSquat(spec) : null, i * FRAME_MS, 1));
  });
  return { events, counter, reps: events.filter((e) => e.type === "RepDetected").length };
}

const depths = (values: number[], extra: Omit<SquatSpec, "depth"> = {}) =>
  values.map((depth) => ({ depth, ...extra }));

describe("synthetic squat builder", () => {
  it("stands straight at depth 0 and puts the hip below the knee at depth 1", () => {
    const stand = makeSquat({ depth: 0 });
    expect(angleDeg(stand[11]!, stand[23]!, stand[25]!)).toBeCloseTo(180, 0);
    expect(angleDeg(stand[23]!, stand[25]!, stand[27]!)).toBeCloseTo(180, 0);
    const deep = makeSquat({ depth: 1 });
    expect(deep[23]!.y).toBeGreaterThan(deep[25]!.y); // hip below knee
    const half = makeSquat({ depth: 0.6 });
    expect(half[23]!.y).toBeLessThan(half[25]!.y); // hip still above knee
  });
});

describe("squat counter", () => {
  it("counts one full squat", () => {
    const { reps, events } = run(depths(squatDepths()));
    expect(reps).toBe(1);
    expect(events).toHaveLength(1);
  });

  it("counts fifteen squats in a row", () => {
    const frames = Array.from({ length: 15 }, () => depths(squatDepths())).flat();
    expect(run(frames).reps).toBe(15);
  });

  it("reports confidence as the lowest visibility seen", () => {
    const { events } = run(depths(squatDepths(), { visibility: 0.7 }));
    expect(events[0]).toMatchObject({ type: "RepDetected", movement: "squat", confidence: 0.7 });
  });

  it("gives a 'go lower' no-rep for a half squat", () => {
    const { reps, events } = run(depths(squatDepths(0.6)));
    expect(reps).toBe(0);
    expect(events).toEqual([expect.objectContaining({ type: "NoRep", reason: "go_lower" })]);
  });

  it("gives a 'stand tall' no-rep for bouncing at the bottom without standing up", () => {
    // Down, up to halfway, down again, then all the way up: one rep + one no-rep.
    const frames = depths([
      ...Array(6).fill(0),
      ...ramp(0, 1, 12),
      ...ramp(1, 0.4, 8),
      ...Array(3).fill(0.4),
      ...ramp(0.4, 1, 8),
      ...ramp(1, 0, 12),
      ...Array(6).fill(0),
    ]);
    const { reps, events } = run(frames);
    expect(reps).toBe(1);
    expect(events[0]).toMatchObject({ type: "NoRep", reason: "stand_tall" });
  });

  it("does not double count jitter with the hip at knee height", () => {
    const atParallel = [0.84, 0.9, 0.83, 0.91, 0.85, 0.89, 0.84, 0.9];
    const frames = depths([...Array(6).fill(0), ...ramp(0, 1, 12), ...atParallel, ...ramp(0.87, 0, 12), ...Array(6).fill(0)]);
    expect(run(frames).reps).toBe(1);
  });

  it("must see a full stand first: starting at the bottom doesn't count", () => {
    const frames = depths([...Array(6).fill(1), ...ramp(1, 0, 12), ...Array(6).fill(0)]);
    expect(run(frames).reps).toBe(0);
  });

  it("counts nothing while lying down", () => {
    expect(run(depths(squatDepths(), { lying: true })).reps).toBe(0);
  });

  it("counts nothing when the legs are barely visible", () => {
    expect(run(depths(squatDepths(), { visibility: 0.3 })).reps).toBe(0);
  });

  it("survives a brief dropout but drops the attempt after a long one", () => {
    const down = depths([...Array(6).fill(0), ...ramp(0, 1, 12), ...Array(4).fill(1)]);
    const up = depths([...ramp(1, 0, 12), ...Array(6).fill(0)]);
    expect(run([...down, ...Array(5).fill(null), ...up]).reps).toBe(1);
    expect(run([...down, ...Array(40).fill(null), ...up]).reps).toBe(0);
  });

  it("reports hints for the UI", () => {
    const { counter } = run([]);
    expect(counter.snapshot().hint).toBe("cant_see_you");
    run(depths(Array(6).fill(0), { lying: true }), counter);
    expect(counter.snapshot().hint).toBe("stand_side_on");
    run(depths(Array(6).fill(0)), counter);
    expect(counter.snapshot().hint).toBe("squat_down");
  });
});
