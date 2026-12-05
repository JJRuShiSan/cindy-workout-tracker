/** Beeps (Web Audio API) + spoken cues (speechSynthesis). Browser only, best effort. */

export type Cue = "rep" | "no_rep" | "one_minute" | "ten_seconds" | "time" | "tick" | "go";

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

function tone(frequency: number, durationMs: number, delayMs = 0, volume = 0.25): void {
  const c = audio();
  if (!c) return;
  const start = c.currentTime + delayMs / 1000;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationMs / 1000);
  osc.connect(gain).connect(c.destination);
  osc.start(start);
  osc.stop(start + durationMs / 1000 + 0.02);
}

function say(text: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

export function playCue(cue: Cue, options: { sound: boolean; speech?: string }): void {
  if (!options.sound) return;
  switch (cue) {
    case "rep":
      tone(880, 90);
      break;
    case "no_rep":
      tone(220, 140);
      tone(196, 180, 160);
      break;
    case "one_minute":
    case "ten_seconds":
      tone(988, 150);
      tone(988, 150, 220);
      break;
    case "tick":
      tone(660, 60, 0, 0.18);
      break;
    case "go":
      tone(988, 350);
      break;
    case "time":
      tone(523, 200);
      tone(659, 200, 230);
      tone(784, 400, 460);
      break;
  }
  if (options.speech) say(options.speech);
}
