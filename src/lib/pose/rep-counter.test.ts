import { describe, expect, it } from "vitest";
import { makePose, pushUpElbows, ramp, type PoseSpec } from "./__fixtures__/synthetic";
import { createPushUpCounter, createRepCounter, type RepCounterEvent } from "./rep-counter";
import { angleDeg, type Landmark } from "./geometry";

const FRAME_MS = 33;

/** Feeds a sequence of poses (or null = nobody in frame) and collects events. */
function run(frames: (PoseSpec | null)[], counter = createPushUpCounter(), startMs = 0) {
  const events: RepCounterEvent[] = [];
  frames.forEach((spec, i) => {
    events.push(...counter.push(spec ? makePose(spec) : null, startMs + i * FRAME_MS, 1));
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
    run(elbows(Array(6).fill(172), { handsUp: true }), counter);
    expect(counter.snapshot().hint).toBe("get_in_position");
    run(elbows(Array(6).fill(172)), counter, 1000);
    expect(counter.snapshot().hint).toBe("go_down");
  });
});

describe("push-up counter: arms only", () => {
  const HIP = 23;
  const ANKLE = 27;
  const LEG_POINTS = [23, 24, 25, 26, 27, 28];

  /** Feeds pushUpElbows poses, letting `edit` change the landmarks of frame i first. */
  const runEdited = (
    edit: (lm: Landmark[], i: number, elbow: number) => void,
    elbowList: number[] = pushUpElbows(),
    fps = 30,
  ) => {
    const counter = createPushUpCounter();
    const events: RepCounterEvent[] = [];
    elbowList.forEach((elbow, i) => {
      const lm = makePose({ elbow });
      edit(lm, i, elbow);
      events.push(...counter.push(lm, (i * 1000) / fps, 1));
    });
    return events;
  };
  const reps = (events: RepCounterEvent[]) => events.filter((e) => e.type === "RepDetected").length;

  it("counts with the hips, knees and ankles out of view (feet out of the frame)", () => {
    const events = runEdited((lm) => {
      for (const i of LEG_POINTS) lm[i] = { ...lm[i]!, visibility: 0.05 };
    });
    expect(events).toEqual([expect.objectContaining({ type: "RepDetected" })]);
  });

  it("counts when the legs read as junk all the way through (loose shorts tracked as legs)", () => {
    const events = runEdited((lm, i) => {
      // Ankle jumping around, sometimes next to the hip, sometimes far off.
      lm[ANKLE] = { ...lm[ANKLE]!, x: lm[HIP]!.x + (i % 2 ? 0.02 : 0.5), y: lm[HIP]!.y + (i % 3 ? 0.4 : -0.3) };
    });
    expect(events).toEqual([expect.objectContaining({ type: "RepDetected" })]);
  });

  it("one stray ankle reading can't turn a good rep into a 'keep your body straight' no-rep", () => {
    const events = runEdited((lm, i) => {
      if (i === 24 || i === 25) lm[ANKLE] = { ...lm[ANKLE]!, y: lm[ANKLE]!.y + 0.15 };
    });
    expect(events).toEqual([expect.objectContaining({ type: "RepDetected" })]);
  });

  it("still gives 'keep your body straight' when the body line is trusted and really sags", () => {
    const events = run(elbows(pushUpElbows(), { body: 140 })).events;
    expect(events).toEqual([expect.objectContaining({ type: "NoRep", reason: "keep_body_straight" })]);
  });

  it("accepts arms that only read about 158 degrees at the top", () => {
    expect(reps(runEdited(() => undefined, pushUpElbows(75, 158)))).toBe(1);
  });

  it("is not reset by a brief flicker of the hands-down reading mid-rep", () => {
    const events = runEdited((lm, i) => {
      // Three frames at the bottom with the wrist read far above the shoulder.
      if (i >= 24 && i <= 26) lm[15] = { ...lm[15]!, y: lm[11]!.y - 0.4 };
    });
    expect(reps(events)).toBe(1);
  });

  it.each([30, 12])("counts at %i fps", (fps) => {
    const frames = Array.from({ length: 3 }, () => pushUpElbows(75, 172, 6)).flat();
    expect(reps(runEdited(() => undefined, frames, fps))).toBe(3);
  });

  it("doesn't count standing arm curls, however well they bend (the hands move, the shoulders don't)", () => {
    const events = runEdited(() => undefined, [...pushUpElbows(40), ...pushUpElbows(40)]).length;
    expect(events).toBeGreaterThan(0); // sanity: planted hands, this one is a real (deep) push-up
    const curls = run(elbows([...pushUpElbows(40), ...pushUpElbows(40)], { standing: true }));
    expect(curls.events).toEqual([]);
  });

  it("doesn't count hands that move with the shoulders staying still (waving), even a shallow one", () => {
    const curls = run(elbows(pushUpElbows(100), { standing: true }));
    expect(curls.events).toEqual([]);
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
