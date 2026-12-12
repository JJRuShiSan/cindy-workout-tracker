import { describe, expect, it } from "vitest";
import {
  makeSquat,
  ramp,
  squatDepths,
  timedSquats,
  type SquatSpec,
  type SquatTiming,
  type TimedFrame,
} from "./__fixtures__/synthetic";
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

/** Like run(), but with each frame's own timestamp (any frame rate). */
function runTimed(frames: TimedFrame<SquatSpec | null>[], counter = createSquatCounter()) {
  const events: RepCounterEvent[] = [];
  for (const { t, spec } of frames) events.push(...counter.push(spec ? makeSquat(spec) : null, t, 1));
  return { events, counter, reps: events.filter((e) => e.type === "RepDetected").length };
}

/** Frames `values` at a steady `fps`. */
const atFps = <T,>(fps: number, specs: T[]): TimedFrame<T>[] => specs.map((spec, i) => ({ t: (i * 1000) / fps, spec }));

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

describe("squat counter: both sides in view", () => {
  /** Five squats; left/right visibility 0.96 vs 0.90, swapping every `n` frames. */
  const flipping = (n: number) =>
    Array.from({ length: 5 }, () => squatDepths())
      .flat()
      .map((depth, i) => {
        const leftBetter = Math.floor(i / n) % 2 === 0;
        return { depth, visibility: leftBetter ? 0.96 : 0.9, otherSideVisibility: leftBetter ? 0.9 : 0.96 };
      });

  it.each([14, 50, 100])("counts all 5 squats when the better side flips every %i frames", (n) => {
    const { reps, events } = run(flipping(n));
    expect(reps).toBe(5);
    expect(events).toHaveLength(5);
  });

  it("switches to the other side when the tracked one drops out of view, keeping the rep", () => {
    const frames = squatDepths().map((depth, i) =>
      // Halfway down, the left side goes out of view; the right side is clear.
      i < 12 ? { depth, visibility: 0.95, otherSideVisibility: 0.85 } : { depth, visibility: 0.3, otherSideVisibility: 0.85 },
    );
    const { reps, counter } = run(frames);
    expect(reps).toBe(1);
    expect(counter.snapshot().visible).toBe(true);
  });
});

describe("squat counter: speed and frame rate", () => {
  /** 0.6 s per squat, bouncing straight out of the bottom and straight back down from the top. */
  const noPause06: SquatTiming = { downMs: 300, bottomMs: 0, upMs: 300, topMs: 0 };
  /** 0.7 s per squat with a brief turn at the bottom and a brief lockout at the top. */
  const brisk07: SquatTiming = { downMs: 250, bottomMs: 100, upMs: 250, topMs: 100 };
  /** 0.6 s per squat, same shape, faster. */
  const brisk06: SquatTiming = { downMs: 200, bottomMs: 100, upMs: 200, topMs: 100 };

  it.each([0, 8, 17, 25])("counts 5 no-pause 0.6 s squats at 30 fps (frames offset %i ms)", (offsetMs) => {
    const { reps, events } = runTimed(timedSquats({ fps: 30, reps: 5, offsetMs }, noPause06));
    expect(reps).toBe(5);
    expect(events).toHaveLength(5);
  });

  it.each([0, 21, 42, 62])("counts 5 brisk 0.7 s squats at 12 fps (frames offset %i ms)", (offsetMs) => {
    const { reps, events } = runTimed(timedSquats({ fps: 12, reps: 5, offsetMs }, brisk07));
    expect(reps).toBe(5);
    expect(events).toHaveLength(5);
  });

  it.each([0, 21, 42, 62])("counts 5 brisk 0.6 s squats at 12 fps (frames offset %i ms)", (offsetMs) => {
    expect(runTimed(timedSquats({ fps: 12, reps: 5, offsetMs }, brisk06)).reps).toBe(5);
  });

  it.each([12, 30])("counts 5 brisk 0.7 s squats at %i fps", (fps) => {
    expect(runTimed(timedSquats({ fps, reps: 5 }, brisk07)).reps).toBe(5);
  });

  it.each([12, 30])("ignores a single-frame spike below parallel in a half squat at %i fps", (fps) => {
    const frames = atFps(fps, depths([...Array(6).fill(0), ...ramp(0, 0.6, 6), 0.6, 1, 0.6, ...ramp(0.6, 0, 6), ...Array(6).fill(0)]));
    const { reps, events } = runTimed(frames);
    expect(reps).toBe(0);
    expect(events).toEqual([expect.objectContaining({ type: "NoRep", reason: "go_lower" })]);
  });

  it.each([12, 30])("ignores a single-frame spike to standing while bouncing at the bottom at %i fps", (fps) => {
    // Down, halfway up, one frame that reads as standing, down again, then all the way up.
    const frames = atFps(
      fps,
      depths([
        ...Array(6).fill(0),
        ...ramp(0, 1, 6),
        1,
        1,
        ...ramp(1, 0.4, 4),
        0,
        0.4,
        ...ramp(0.4, 1, 4),
        1,
        1,
        ...ramp(1, 0, 6),
        ...Array(6).fill(0),
      ]),
    );
    const { events } = runTimed(frames);
    expect(events).toEqual([
      expect.objectContaining({ type: "NoRep", reason: "stand_tall" }),
      expect.objectContaining({ type: "RepDetected" }),
    ]);
  });
});

describe("squat counter: losing the body", () => {
  const down = depths([...Array(6).fill(0), ...ramp(0, 1, 12), ...Array(4).fill(1)]);
  const up = depths([...ramp(1, 0, 12), ...Array(6).fill(0)]);

  it("tells the athlete when a rep in progress is dropped because the body was lost", () => {
    const { reps, events } = run([...down, ...Array(40).fill(null), ...up]);
    expect(reps).toBe(0);
    expect(events).toEqual([expect.objectContaining({ type: "NoRep", movement: "squat", reason: "lost_you" })]);
    // Given up once the body has been gone for more than lostMs (500 ms) after the last frame seen.
    const lastSeenMs = (down.length - 1) * FRAME_MS;
    expect((events[0] as { at: number }).at - lastSeenMs).toBeGreaterThan(500);
    expect((events[0] as { at: number }).at - lastSeenMs).toBeLessThanOrEqual(500 + FRAME_MS);
  });

  it("drops the rep after a long gap with no frames at all (tab in the background)", () => {
    const gapped: TimedFrame<SquatSpec>[] = [
      ...down.map((spec, i) => ({ t: i * FRAME_MS, spec })),
      ...up.map((spec, i) => ({ t: down.length * FRAME_MS + 10_000 + i * FRAME_MS, spec })),
    ];
    const { reps, events } = runTimed(gapped);
    expect(reps).toBe(0);
    expect(events).toEqual([expect.objectContaining({ type: "NoRep", reason: "lost_you" })]);
  });

  it("says nothing when the body is lost between reps", () => {
    const { events } = run([...depths(squatDepths()), ...Array(40).fill(null)]);
    expect(events.map((e) => e.type)).toEqual(["RepDetected"]);
  });

  it("times the dropout in milliseconds, not frames", () => {
    // 12 fps: 5 missing frames (~420 ms) are bridged; 7 (~580 ms) drop the rep.
    const at12 = (gap: number) => atFps(12, [...down, ...Array(gap).fill(null), ...up]);
    expect(runTimed(at12(5)).reps).toBe(1);
    const dropped = runTimed(at12(7));
    expect(dropped.reps).toBe(0);
    expect(dropped.events).toEqual([expect.objectContaining({ type: "NoRep", reason: "lost_you" })]);
  });
});
