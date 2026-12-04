import { describe, it } from "vitest";

/**
 * Replay tests: each fixture in __fixtures__/ is a recorded landmark sequence
 * with a known rep count. No camera or video needed.
 */
describe("rep counter replay fixtures", () => {
  it.todo("counts pull-ups in pull-up fixtures");
  it.todo("counts push-ups in push-up fixtures");
  it.todo("counts squats in squat fixtures");
  it.todo("emits NoRep for half reps");
  it.todo("does not double-count on jitter (debounce)");
});
