/** Beeps (Web Audio API) + spoken cues (speechSynthesis). Browser only. */

export type Cue = "rep" | "no_rep" | "next_movement" | "one_minute" | "ten_seconds" | "time";

export function playCue(_cue: Cue, _options: { sound: boolean; speech?: string }): void {
  // TODO: implement.
  throw new Error("Not implemented: playCue");
}
