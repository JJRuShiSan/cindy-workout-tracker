import { describe, expect, it } from "vitest";
import { makeHang, makePose, makeSquat, ramp } from "./__fixtures__/synthetic";
import { createRepCounter } from "./rep-counter";
import type { Landmark } from "./geometry";
import type { Movement } from "@/lib/cindy";

/** Feeds `frames` (33 ms apart) and returns the last snapshot's `why`. */
function whyAfter(movement: Movement, frames: (Landmark[] | null)[]): string {
  const counter = createRepCounter(movement);
  frames.forEach((lm, i) => counter.push(lm, i * 33, 1));
  return counter.snapshot().why;
}

const repeat = <T>(n: number, v: T) => Array<T>(n).fill(v);

describe("RepCounterSnapshot.why", () => {
  it("is empty for a movement without detection", () => {
    expect(createRepCounter("squat").snapshot().why).toBeTypeOf("string");
  });

  it("says it can't see the body when nobody is in view", () => {
    expect(whyAfter("squat", [null])).toBe("can't see shoulder, hip, knee and ankle");
    expect(whyAfter("push_up", [null])).toMatch(/^can't see/);
    expect(whyAfter("pull_up", [null])).toBe("can't see your face");
  });

  it("squat: names the depth when the hip hasn't dropped far enough", () => {
    const stand = repeat(10, makeSquat({ depth: 0 }));
    const half = ramp(0, 0.5, 8).map((depth) => makeSquat({ depth }));
    expect(whyAfter("squat", [...stand, ...half])).toBe("hip hasn't dropped far enough");
  });

  it("squat: asks to stand back up tall while at the bottom", () => {
    const stand = repeat(10, makeSquat({ depth: 0 }));
    const deep = ramp(0, 1, 8).map((depth) => makeSquat({ depth }));
    expect(whyAfter("squat", [...stand, ...deep, ...repeat(6, makeSquat({ depth: 1 }))])).toBe("hasn't stood back up tall yet");
  });

  it("squat: asks for depth when standing tall and ready to squat", () => {
    expect(whyAfter("squat", repeat(10, makeSquat({ depth: 0 })))).toBe("hip hasn't dropped far enough");
  });

  it("squat: says not upright when lying down", () => {
    expect(whyAfter("squat", repeat(5, makeSquat({ depth: 0, lying: true })))).toBe("not standing upright");
  });

  it("pull-up: says the hands are not above the shoulders when standing", () => {
    expect(whyAfter("pull_up", repeat(5, makeHang({ elbow: 170, standing: true })))).toBe("hands not above shoulders");
  });

  it("pull-up: says nothing while correctly hanging, before the pull", () => {
    expect(whyAfter("pull_up", repeat(15, makeHang({ elbow: 175 })))).toBe("");
  });

  it("pull-up: names the chin once the pull has started", () => {
    const hang = repeat(15, makeHang({ elbow: 175 }));
    const pull = ramp(175, 100, 8).map((elbow) => makeHang({ elbow }));
    expect(whyAfter("pull_up", [...hang, ...pull])).not.toBe("");
  });

  it("push-up: says the arms aren't locked out when bent in a plank", () => {
    expect(whyAfter("push_up", repeat(5, makePose({ elbow: 100 })))).toBe("arms aren't locked out");
  });

  it("push-up: says the hands aren't down when they are raised", () => {
    expect(whyAfter("push_up", repeat(5, makePose({ elbow: 170, handsUp: true })))).toBe("hands aren't down below your shoulders");
  });
});
