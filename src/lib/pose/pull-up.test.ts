import { describe, expect, it } from "vitest";
import {
  makeArms,
  makeHang,
  makeRaisedArms,
  pullUpElbows,
  ramp,
  type ArmsSpec,
  type HangSpec,
} from "./__fixtures__/synthetic";
import { angleDeg } from "./geometry";
import { createPullUpCounter, type RepCounterEvent } from "./rep-counter";

const FRAME_MS = 33;

function run(frames: (HangSpec | null)[], counter = createPullUpCounter()) {
  const events: RepCounterEvent[] = [];
  frames.forEach((spec, i) => {
    events.push(...counter.push(spec ? makeHang(spec) : null, i * FRAME_MS, 1));
  });
  return { events, counter, reps: events.filter((e) => e.type === "RepDetected").length };
}

const elbows = (angles: number[], extra: Omit<HangSpec, "elbow"> = {}) =>
  angles.map((elbow) => ({ elbow, ...extra }));

describe("synthetic hang builder", () => {
  it("produces the requested elbow angle and puts the nose over the bar at the top", () => {
    const top = makeHang({ elbow: 45 });
    expect(angleDeg(top[11]!, top[13]!, top[15]!)).toBeCloseTo(45, 0);
    expect(top[0]!.y).toBeLessThan(top[15]!.y); // nose above the hands
    const hang = makeHang({ elbow: 170 });
    expect(hang[0]!.y).toBeGreaterThan(hang[15]!.y);
  });
});

describe("pull-up counter", () => {
  it("counts one full pull-up", () => {
    const { reps, events } = run(elbows(pullUpElbows()));
    expect(reps).toBe(1);
    expect(events).toHaveLength(1);
  });

  it("counts five pull-ups in a row", () => {
    const frames = Array.from({ length: 5 }, () => elbows(pullUpElbows())).flat();
    expect(run(frames).reps).toBe(5);
  });

  it("reports confidence as the lowest visibility seen", () => {
    const { events } = run(elbows(pullUpElbows(), { visibility: 0.75 }));
    expect(events[0]).toMatchObject({ type: "RepDetected", movement: "pull_up", confidence: 0.75 });
  });

  it("gives a 'chin over the bar' no-rep for a half pull-up", () => {
    const { reps, events } = run(elbows(pullUpElbows(95)));
    expect(reps).toBe(0);
    expect(events).toEqual([expect.objectContaining({ type: "NoRep", reason: "chin_over_bar" })]);
  });

  it("needs a full hang between reps", () => {
    // Up, down only to 110° (not straight), up again, then a full hang.
    const frames = elbows([
      ...Array(6).fill(170),
      ...ramp(170, 45, 12),
      ...ramp(45, 110, 10),
      ...Array(4).fill(110),
      ...ramp(110, 45, 10),
      ...ramp(45, 170, 12),
      ...Array(6).fill(170),
    ]);
    const { reps, events } = run(frames);
    expect(reps).toBe(1);
    expect(events.at(-1)).toMatchObject({ type: "NoRep", reason: "full_hang" });
  });

  it("does not double count jitter with the chin at the bar", () => {
    const atBar = [55, 65, 54, 66, 56, 64, 55, 65];
    const frames = elbows([...Array(6).fill(170), ...ramp(170, 45, 12), ...atBar, ...ramp(60, 170, 12), ...Array(6).fill(170)]);
    expect(run(frames).reps).toBe(1);
  });

  it("must see a straight-arm hang first: starting at the top doesn't count", () => {
    const frames = elbows([...Array(6).fill(45), ...ramp(45, 170, 12), ...Array(6).fill(170)]);
    expect(run(frames).reps).toBe(0);
  });

  it("counts nothing while standing with hands down", () => {
    expect(run(elbows(pullUpElbows(), { standing: true })).reps).toBe(0);
  });

  it("counts nothing when the arms are barely visible", () => {
    expect(run(elbows(pullUpElbows(), { visibility: 0.3 })).reps).toBe(0);
  });

  it("survives a brief dropout but drops the attempt after a long one", () => {
    const pull = elbows([...Array(6).fill(170), ...ramp(170, 100, 8)]);
    const finish = elbows([...ramp(100, 45, 6), ...Array(4).fill(45), ...ramp(45, 170, 12)]);
    expect(run([...pull, ...Array(5).fill(null), ...finish]).reps).toBe(1);
    expect(run([...pull, ...Array(40).fill(null), ...finish]).reps).toBe(0);
  });

  it("reports hints for the UI", () => {
    const { counter } = run([]);
    expect(counter.snapshot().hint).toBe("cant_see_you");
    run(elbows(Array(6).fill(170), { standing: true }), counter);
    expect(counter.snapshot().hint).toBe("get_on_bar");
    run(elbows(Array(6).fill(170)), counter);
    expect(counter.snapshot().hint).toBe("pull_up");
  });
});

describe("pull-up counter: a rep needs a real pull", () => {
  /** Standing, no bar: arms straight overhead, then hands lowered to head height, elbows bending. */
  const lowerArms = (fps: number) => {
    const handYs = [...Array(10).fill(0.11), ...ramp(0.11, 0.26, 12), ...Array(10).fill(0.26)];
    const counter = createPullUpCounter();
    const events: RepCounterEvent[] = [];
    handYs.forEach((handY, i) => events.push(...counter.push(makeRaisedArms({ handY }), (i * 1000) / fps, 1)));
    return { events, counter };
  };

  it("doesn't count lowering the arms to head height as a pull-up (front view, no bar)", () => {
    const first = makeRaisedArms({ handY: 0.11 });
    expect(first[11]!.y).toBe(0.35); // shoulders
    expect(first[0]!.y).toBe(0.23); // nose
    expect(angleDeg(first[11]!, first[13]!, first[15]!)).toBeCloseTo(180, 0);
    const last = makeRaisedArms({ handY: 0.26 });
    expect(angleDeg(last[11]!, last[13]!, last[15]!)).toBeLessThan(60); // elbows bent, nose above the hands

    for (const fps of [30, 12]) {
      expect(lowerArms(fps).events.filter((e) => e.type === "RepDetected")).toEqual([]);
    }
  });

  it("doesn't treat hands at head height as hanging from the bar", () => {
    const counter = createPullUpCounter();
    Array.from({ length: 10 }, (_, i) => counter.push(makeRaisedArms({ handY: 0.26 }), i * FRAME_MS, 1));
    expect(counter.snapshot().hint).toBe("get_on_bar");
    expect(counter.snapshot().phase).toBe("searching");
  });

  /** Feeds makeArms frames at `fps`; returns the events. */
  const runArms = (specs: ArmsSpec[], fps: number) => {
    const counter = createPullUpCounter();
    return specs.flatMap((spec, i) => counter.push(makeArms(spec), (i * 1000) / fps, 1));
  };

  it.each([30, 12])("doesn't count arms pointed at the camera, elbows bent, then tiptoes (%i fps)", (fps) => {
    // Arms at the camera look tiny in 2D: straight arms put the hands only 0.04 above the shoulders.
    const straight = makeArms({ handY: 0.31, elbow: 178 });
    const upperArm2d = Math.hypot(straight[11]!.x - straight[13]!.x, straight[11]!.y - straight[13]!.y);
    expect(upperArm2d).toBeLessThan(0.025);
    const frames: ArmsSpec[] = [
      ...Array(10).fill({ handY: 0.31, elbow: 178 }),
      // Bend the elbows, hands stay put.
      ...ramp(178, 60, 8).map((elbow) => ({ handY: 0.31, elbow })),
      // Rise 0.025 of the frame (tiptoes), hands still put.
      ...ramp(0.35, 0.325, 4).map((shoulderY) => ({ handY: 0.31, elbow: 60, shoulderY })),
      ...Array(10).fill({ handY: 0.31, elbow: 60, shoulderY: 0.325 }),
    ];
    expect(runArms(frames, fps).filter((e) => e.type === "RepDetected")).toEqual([]);
  });

  it("needs the shoulders to rise: chin over with the hands still 'on the bar' but no body rise", () => {
    // Straight-arm "hang" with the hands 1.25 upper arms above the shoulders, then the
    // elbows bend and the hands sink 0.04 (under barDropMax) so the nose clears them.
    // Nothing but the rise check stops this one.
    const frames: ArmsSpec[] = [
      ...Array(10).fill({ handY: 0.23, elbow: 178 }),
      ...ramp(178, 60, 8).map((elbow, i) => ({ handY: 0.23 + (0.04 * (i + 1)) / 8, elbow })),
      ...Array(10).fill({ handY: 0.27, elbow: 60 }),
    ];
    for (const fps of [30, 12]) {
      const events = runArms(frames, fps);
      expect(events.filter((e) => e.type === "RepDetected")).toEqual([]);
    }
  });

  it("counts honest pull-ups at 12 fps too", () => {
    const counter = createPullUpCounter();
    const frames = Array.from({ length: 5 }, () => pullUpElbows(45, 170, 6)).flat();
    let reps = 0;
    frames.forEach((elbow, i) => {
      for (const e of counter.push(makeHang({ elbow }), (i * 1000) / 12, 1)) if (e.type === "RepDetected") reps++;
    });
    expect(reps).toBe(5);
  });
});

describe("pull-up counter: losing the body", () => {
  const pull = elbows([...Array(6).fill(170), ...ramp(170, 100, 8)]);
  const finish = elbows([...ramp(100, 45, 6), ...Array(4).fill(45), ...ramp(45, 170, 12)]);

  it("tells the athlete when a pull in progress is dropped because the body was lost", () => {
    const { reps, events } = run([...pull, ...Array(40).fill(null), ...finish]);
    expect(reps).toBe(0);
    expect(events).toEqual([expect.objectContaining({ type: "NoRep", movement: "pull_up", reason: "lost_you" })]);
  });

  it("drops the pull after a long gap with no frames at all (tab in the background)", () => {
    const counter = createPullUpCounter();
    const events: RepCounterEvent[] = [];
    pull.forEach((spec, i) => events.push(...counter.push(makeHang(spec), i * FRAME_MS, 1)));
    const resumeMs = pull.length * FRAME_MS + 10_000;
    finish.forEach((spec, i) => events.push(...counter.push(makeHang(spec), resumeMs + i * FRAME_MS, 1)));
    expect(events.filter((e) => e.type === "RepDetected")).toEqual([]);
    expect(events[0]).toMatchObject({ type: "NoRep", reason: "lost_you", at: resumeMs });
  });

  it("says nothing when the body is lost while hanging, before any pull", () => {
    expect(run([...elbows(Array(10).fill(170)), ...Array(40).fill(null)]).events).toEqual([]);
  });

  it("says nothing when the body is lost after a counted rep", () => {
    const { events } = run([...elbows(pullUpElbows()), ...Array(40).fill(null)]);
    expect(events.map((e) => e.type)).toEqual(["RepDetected"]);
  });
});
