import { describe, expect, it } from "vitest";
import { makeHang, pullUpElbows, ramp, type HangSpec } from "./__fixtures__/synthetic";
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
