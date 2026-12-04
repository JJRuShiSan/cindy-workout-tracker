/** Haptic + sound cues for the live screen. Browser-only, best effort. */

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  audioContext ??= new Ctor();
  if (audioContext.state === "suspended") void audioContext.resume();
  return audioContext;
}

export function vibrate(pattern: number | number[]): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(pattern);
}

export function beep(frequency = 880, durationMs = 120, volume = 0.2): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = frequency;
  osc.type = "sine";
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + durationMs / 1000);
}

export type Cue = "tap" | "round" | "warning" | "final" | "time";

export function cue(kind: Cue, opts: { sound: boolean; haptics: boolean }): void {
  const patterns: Record<Cue, { vib: number | number[]; tones: [number, number][] }> = {
    tap: { vib: 30, tones: [[660, 70]] },
    round: { vib: [40, 40, 40], tones: [[660, 70], [990, 120]] },
    warning: { vib: [100, 60, 100], tones: [[880, 150], [880, 150]] },
    final: { vib: 200, tones: [[1046, 200]] },
    time: { vib: [300, 100, 300, 100, 600], tones: [[523, 200], [659, 200], [784, 400]] },
  };
  const p = patterns[kind];
  if (opts.haptics) vibrate(p.vib);
  if (opts.sound) {
    let delay = 0;
    for (const [freq, ms] of p.tones) {
      window.setTimeout(() => beep(freq, ms), delay);
      delay += ms + 40;
    }
  }
}
