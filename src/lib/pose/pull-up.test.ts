import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { poseRecordingSchema } from "@/validators/pose-recording.validator";
import { PULL_UP } from "./movements";
import {
  makeArms,
  makeHang,
  makeRaisedArms,
  pullUpElbows,
  ramp,
  type ArmsSpec,
  type HangSpec,
} from "./__fixtures__/synthetic";
import { angleDeg, type Landmark } from "./geometry";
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

  it("counts a pull whose chin gets close to the bar line, but not one that stops about half way", () => {
    // Synthetic nose height above the hands is 1 - 2 sin(elbow / 2) upper arms:
    // 70 degrees reads -0.15 (a real top, over the -0.4 line), 100 degrees reads -0.53 (half pull).
    expect(run(elbows(pullUpElbows(70))).reps).toBe(1);
    const half = run(elbows(pullUpElbows(100)));
    expect(half.reps).toBe(0);
    expect(half.events).toEqual([expect.objectContaining({ type: "NoRep", reason: "chin_over_bar" })]);
  });

  it("ignores a one-frame elbow glitch while hanging", () => {
    const frames = elbows([...Array(8).fill(170), 20, ...Array(8).fill(170)]);
    expect(run(frames).events).toEqual([]);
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

describe("pull-up counter: from behind, closed grip, glitches", () => {
  const runLm = (frames: Landmark[][]) => {
    const counter = createPullUpCounter();
    const events = frames.flatMap((lm, i) => counter.push(lm, i * FRAME_MS, 1));
    return { events, reps: events.filter((e) => e.type === "RepDetected").length };
  };
  const hangs = (angles: number[]) => angles.map((elbow) => makeHang({ elbow }));

  it("counts reps from a hang whose elbows read about 125 degrees (seen from behind) when the top is clear", () => {
    const pull = (top: number) => [...Array(6).fill(125), ...ramp(125, top, 10), ...Array(4).fill(top), ...ramp(top, 125, 10), ...Array(6).fill(125)];
    expect(runLm(hangs([...pull(45), ...pull(45)])).reps).toBe(2);
  });

  it("asks for a clearer top when the hang never read straight: a short pull from a bent hang gives no rep", () => {
    // 70 degrees reads -0.15 (counts from a straight hang, see above) but not from an unchecked hang.
    const pull = [...Array(6).fill(125), ...ramp(125, 70, 10), ...Array(4).fill(70), ...ramp(70, 125, 10), ...Array(6).fill(125)];
    expect(runLm(hangs(pull)).reps).toBe(0);
  });

  it("doesn't take a hold at 100 degrees (bent arms, mid-pull) for a hang", () => {
    const frames = hangs([...Array(6).fill(170), ...ramp(170, 100, 8), ...Array(10).fill(100), ...ramp(100, 45, 8), ...Array(4).fill(45)]);
    // Rep counts once (the pull is real); no second rep and no 'hang' reset from the 100-degree hold.
    expect(runLm(frames).events.filter((e) => e.type === "NoRep")).toEqual([]);
  });

  it("uses the eyes and ears for the head when the nose isn't seen (facing away)", () => {
    const frames = hangs(pullUpElbows()).map((lm) => {
      const out = lm.map((l) => ({ ...l }));
      for (const i of [2, 5]) out[i] = { ...out[0]!, visibility: 0.95 };
      out[0] = { ...out[0]!, visibility: 0.1 };
      return out;
    });
    expect(runLm(frames).reps).toBe(1);
  });

  it("is not thrown by one hand read far too low at the top of the pull", () => {
    const frames = hangs(pullUpElbows()).map((lm, i) => {
      const atTop = i >= 14 && i <= 22;
      if (!atTop) return lm;
      const out = lm.map((l) => ({ ...l }));
      out[16] = { ...out[16]!, y: out[16]!.y + 0.4 };
      return out;
    });
    expect(runLm(frames).reps).toBe(1);
  });

  it("ignores a one-frame hands-down glitch while hanging with the shoulders still", () => {
    const frames = hangs(Array(14).fill(170)).map((lm, i) => {
      if (i !== 8) return lm;
      const out = lm.map((l) => ({ ...l }));
      out[15] = { ...out[15]!, y: out[15]!.y + 0.3 };
      out[16] = { ...out[16]!, y: out[16]!.y + 0.3 };
      return out;
    });
    expect(runLm(frames).events).toEqual([]);
  });
});

describe("pull-up counter: head, bar and no-rep rules", () => {
  const runLm = (frames: Landmark[][], counter = createPullUpCounter()) => {
    const events = frames.flatMap((lm, i) => counter.push(lm, i * FRAME_MS, 1));
    return { events, counter, reps: events.filter((e) => e.type === "RepDetected").length };
  };
  it("takes the head height as the mean of the eyes and ears that are seen (nose hidden)", () => {
    const base = makeHang({ elbow: 170 });
    const withHead = (points: Record<number, number>) => {
      const lm = base.map((l) => ({ ...l }));
      lm[0] = { ...lm[0]!, visibility: 0.1 };
      for (const i of [2, 5, 7, 8]) lm[i] = { ...lm[0]!, visibility: 0.1 };
      for (const [i, y] of Object.entries(points)) lm[Number(i)] = { ...lm[0]!, y, visibility: 0.95 };
      return lm;
    };
    const barY = base[15]!.y;
    const unit = 0.12;
    const chinFor = (ys: number[]) => (barY - ys.reduce((a, b) => a + b, 0) / ys.length) / unit;
    const eyeY = 0.2;
    const earY = 0.32; // 0.12 lower: mean differs from either point alone by 0.5 upper arms
    const readoutOf = (lm: Landmark[]) => {
      const counter = createPullUpCounter();
      counter.push(lm, 0, 1);
      return counter.snapshot().readout;
    };
    const fmtChin = (v: number) => `Chin ${v >= 0 ? "+" : ""}${v.toFixed(1)}`;
    expect(readoutOf(withHead({ 2: eyeY, 7: earY }))).toContain(fmtChin(chinFor([eyeY, earY])));
    expect(readoutOf(withHead({ 2: eyeY }))).toContain(fmtChin(chinFor([eyeY])));
    expect(fmtChin(chinFor([eyeY, earY]))).not.toBe(fmtChin(chinFor([eyeY])));
  });

  it("an arm lowered slowly (the bar can only move up) is a let-go, not a new hang", () => {
    const counter = createPullUpCounter();
    const phases: string[] = [];
    const feed = (lm: Landmark[], i: number) => {
      counter.push(lm, i * FRAME_MS, 1);
      phases.push(counter.snapshot().phase);
    };
    let i = 0;
    for (; i < 12; i++) feed(makeHang({ elbow: 170 }), i);
    expect(phases.at(-1)).toBe("down");
    // Both hands slide down 0.07 of the frame (0.6 upper arms) in 20 frames, arms still straight and above the shoulders.
    for (let k = 1; k <= 20; k++, i++) {
      const lm = makeHang({ elbow: 170 }).map((l) => ({ ...l }));
      for (const w of [15, 16]) lm[w] = { ...lm[w]!, y: lm[w]!.y + (0.07 * k) / 20 };
      feed(lm, i);
    }
    expect(phases.slice(12)).toContain("searching");
  });

  it("settling into the hang (elbows bend, body doesn't rise) is not a 'chin over the bar' no-rep", () => {
    const hang = makeHang({ elbow: 170 });
    const settle = (elbow: number) => {
      const lm = makeHang({ elbow }).map((l) => ({ ...l }));
      for (const j of [11, 12, 23, 24]) lm[j] = { ...lm[j]!, y: hang[j]!.y }; // shoulders and hips stay at the hang
      lm[0] = { ...hang[0]! };
      return lm;
    };
    const frames = [...Array(8).fill(170), ...ramp(170, 100, 5), ...Array(6).fill(100), ...ramp(100, 170, 5), ...Array(8).fill(170)].map(settle);
    expect(runLm(frames).events).toEqual([]);
    // With the rule off (noRepRiseMin 0) the same movement is reported as a failed pull.
    const off = runLm(frames, createPullUpCounter({ ...PULL_UP, noRepRiseMin: 0 }));
    expect(off.events).toEqual([expect.objectContaining({ type: "NoRep", reason: "chin_over_bar" })]);
  });

  it("keeps counting when both wrists spike up for one frame in 40 (clip data, facing away)", () => {
    const file = join(import.meta.dirname, "__fixtures__", "recordings", "pull-up-angled-2026-12-14-1451.json");
    const rec = poseRecordingSchema.parse(JSON.parse(readFileSync(file, "utf8")));
    const run = (spike: boolean) => {
      const counter = createPullUpCounter();
      let reps = 0;
      rec.frames.forEach((fr, i) => {
        let lm: Landmark[] | null = fr.landmarks.length ? fr.landmarks : null;
        if (spike && lm && i % 40 === 20) {
          lm = lm.map((l) => ({ ...l }));
          for (const w of [15, 16]) lm[w] = { ...lm[w]!, y: lm[w]!.y - 0.05 };
        }
        for (const e of counter.push(lm, fr.t, rec.aspectRatio ?? 0.5625)) if (e.type === "RepDetected") reps++;
      });
      return reps;
    };
    expect(run(false)).toBe(5);
    expect(run(true)).toBe(5);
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
