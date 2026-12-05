/** Short tones (Web Audio API) for workout events. Nothing is spoken. Browser only, best effort. */

export type Cue =
  | "rep" // camera counted a rep
  | "no_rep" // camera saw a rep that didn't count
  | "click" // +1 / −1 by hand
  | "set_done" // last rep of a movement's set
  | "round_done" // last rep of a round
  | "one_minute"
  | "final_tick" // each of the last 10 seconds
  | "time" // 0:00
  | "tick" // get-ready countdown on the start screen
  | "go";

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/**
 * Call once from a tap (e.g. "Turn on camera"): browsers only allow sound
 * after a user gesture, and later cues come from the camera, not a tap.
 */
export function unlockAudio(): void {
  audio();
}

function tone(frequency: number, durationMs: number, delayMs = 0, volume = 0.25, type: OscillatorType = "sine"): void {
  const c = audio();
  if (!c) return;
  const start = c.currentTime + delayMs / 1000;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationMs / 1000);
  osc.connect(gain).connect(c.destination);
  osc.start(start);
  osc.stop(start + durationMs / 1000 + 0.02);
}

export function playCue(cue: Cue, options: { sound: boolean }): void {
  if (!options.sound) return;
  switch (cue) {
    case "rep":
      tone(880, 90);
      break;
    case "no_rep":
      tone(150, 280, 0, 0.2, "sawtooth");
      break;
    case "click":
      tone(1200, 25, 0, 0.12);
      break;
    case "set_done":
      tone(660, 120);
      tone(990, 180, 130);
      break;
    case "round_done":
      tone(523, 120);
      tone(659, 120, 130);
      tone(784, 260, 260);
      break;
    case "one_minute":
      tone(740, 300);
      tone(740, 300, 400);
      break;
    case "final_tick":
      tone(520, 40, 0, 0.22, "square");
      break;
    case "time":
      tone(440, 600, 0, 0.3, "square");
      tone(330, 600, 600, 0.3, "square");
      break;
    case "tick":
      tone(660, 60, 0, 0.18);
      break;
    case "go":
      tone(1320, 350);
      break;
  }
}
