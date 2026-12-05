import { describe, expect, it } from "vitest";
import { checkFraming, framingChecks } from "./framing";
import type { Landmark } from "./geometry";
import { LANDMARK } from "./movements";

type Points = Partial<Record<keyof typeof LANDMARK, [number, number]>>;

/** 33 landmarks; the named ones are visible at (x, y), the rest unseen. */
function pose(points: Points, visibility = 0.9): Landmark[] {
  const out: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0 }));
  for (const [name, [x, y]] of Object.entries(points) as [keyof typeof LANDMARK, [number, number]][]) {
    out[LANDMARK[name]] = { x, y, z: 0, visibility };
  }
  return out;
}

/** Standing side-on, arms down, filling most of the frame height. */
const STANDING: Points = {
  NOSE: [0.5, 0.15],
  LEFT_SHOULDER: [0.5, 0.25],
  RIGHT_SHOULDER: [0.5, 0.25],
  LEFT_ELBOW: [0.5, 0.38],
  RIGHT_ELBOW: [0.5, 0.38],
  LEFT_WRIST: [0.5, 0.5],
  RIGHT_WRIST: [0.5, 0.5],
  LEFT_HIP: [0.5, 0.52],
  RIGHT_HIP: [0.5, 0.52],
  LEFT_KNEE: [0.5, 0.7],
  RIGHT_KNEE: [0.5, 0.7],
  LEFT_ANKLE: [0.5, 0.88],
  RIGHT_ANKLE: [0.5, 0.88],
};

describe("checkFraming", () => {
  it("is ok when the whole body is in view and no bar is needed", () => {
    expect(checkFraming(pose(STANDING), { requireBar: false })).toEqual({ ok: true });
  });

  it("finds no person without landmarks", () => {
    expect(checkFraming(null, { requireBar: false })).toEqual({ ok: false, reason: "no_person" });
    expect(checkFraming(pose({}), { requireBar: false })).toEqual({ ok: false, reason: "no_person" });
  });

  it("reports a partial body when the feet are out of view", () => {
    const { LEFT_ANKLE: _l, RIGHT_ANKLE: _r, ...noFeet } = STANDING;
    expect(checkFraming(pose(noFeet), { requireBar: false })).toEqual({ ok: false, reason: "partial_body" });
  });

  it("reports a partial body when the feet are at the very edge", () => {
    const feetOnEdge = { ...STANDING, LEFT_ANKLE: [0.5, 0.999], RIGHT_ANKLE: [0.5, 0.999] } as Points;
    expect(checkFraming(pose(feetOnEdge), { requireBar: false })).toEqual({ ok: false, reason: "partial_body" });
  });

  it("reports too close when the body fills the frame height", () => {
    const tall = { ...STANDING, NOSE: [0.5, 0.03], LEFT_ANKLE: [0.5, 0.98], RIGHT_ANKLE: [0.5, 0.98] } as Points;
    expect(checkFraming(pose(tall), { requireBar: false })).toEqual({ ok: false, reason: "too_close" });
  });

  it("needs the bar until the hands have been seen above the head", () => {
    expect(checkFraming(pose(STANDING), { requireBar: true })).toEqual({ ok: false, reason: "bar_not_visible" });
    expect(checkFraming(pose(STANDING), { requireBar: true, barSeen: true })).toEqual({ ok: true });
  });

  it("sees the bar when both hands are above the head", () => {
    const reaching = { ...STANDING, LEFT_WRIST: [0.5, 0.05], RIGHT_WRIST: [0.5, 0.05] } as Points;
    expect(framingChecks(pose(reaching)).handsUp).toBe(true);
    expect(checkFraming(pose(reaching), { requireBar: true })).toEqual({ ok: true });
  });

  it("ignores landmarks the model isn't sure about", () => {
    expect(checkFraming(pose(STANDING, 0.2), { requireBar: false })).toEqual({ ok: false, reason: "no_person" });
  });
});
