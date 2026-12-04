/** Pure geometry helpers over pose landmarks. No React, no I/O. */

export interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

/** Angle ABC in degrees (vertex at b). */
export function angleDeg(_a: Landmark, _b: Landmark, _c: Landmark): number {
  // TODO: implement.
  throw new Error("Not implemented: angleDeg");
}

/** Whether every landmark in `indices` has visibility ≥ minVisibility. */
export function areVisible(
  _landmarks: readonly Landmark[],
  _indices: readonly number[],
  _minVisibility: number,
): boolean {
  // TODO: implement.
  throw new Error("Not implemented: areVisible");
}

/** Short moving average over the last N frames, to reduce jitter. */
export function createSmoother(_windowSize: number): (landmarks: Landmark[]) => Landmark[] {
  // TODO: implement.
  throw new Error("Not implemented: createSmoother");
}
