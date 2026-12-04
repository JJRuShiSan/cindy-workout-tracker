/** "Is the full body (and the bar) in frame?" — used by the setup screen. */
import type { Landmark } from "./geometry";

export type FramingStatus =
  | { ok: true }
  | { ok: false; reason: "no_person" | "partial_body" | "bar_not_visible" | "too_close" };

export function checkFraming(
  _landmarks: readonly Landmark[] | null,
  _options: { requireBar: boolean },
): FramingStatus {
  // TODO: implement.
  throw new Error("Not implemented: checkFraming");
}
