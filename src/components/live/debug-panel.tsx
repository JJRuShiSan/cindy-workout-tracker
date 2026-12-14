"use client";

import { useCallback, useId, useImperativeHandle, useRef, useState, type RefObject } from "react";
import { pillButtonClass } from "@/components/pill-button";
import { textFieldClass } from "@/components/text-field";
import { usePoseRecorder } from "@/hooks/use-pose-recorder";
import { MOVEMENTS, type Movement } from "@/lib/cindy";
import type { Landmark } from "@/lib/pose/geometry";
import type { RecordingView } from "@/lib/pose/recording";
import { cn } from "@/lib/utils";

/** What the live screen calls, every frame, without re-rendering React. */
export interface DebugPanelHandle {
  setReadout(text: string): void;
  setWhy(text: string): void;
  /** A rep or no-rep the counter produced (shown only; never logged in override mode). */
  logEvent(text: string): void;
  /** Raw frame for the recorder. Ignored unless recording. */
  tap(landmarks: Landmark[] | null, timestampMs: number, world: Landmark[] | null, aspectRatio: number): void;
}

const MOVEMENT_LABEL: Record<Movement, string> = { pull_up: "Pull-up", push_up: "Push-up", squat: "Squat" };
const VIEWS: readonly { value: RecordingView; label: string }[] = [
  { value: "front", label: "Front" },
  { value: "side", label: "Side" },
  { value: "angled", label: "Angled" },
];
const MAX_EVENTS = 4;

const pad = (n: number) => String(n).padStart(2, "0");
/** "2026-12-14-1530" in the phone's local time. */
const stamp = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;

const buttonClass = (variant: "primary" | "secondary") => pillButtonClass(variant, "mx-0 h-10 w-full text-caption");
const labelClass = "flex flex-col gap-1 text-caption text-secondary";

/**
 * Debug tools for the live screen (only loaded with `?debug=1`): the live
 * readout, a landmark recorder and download/share of the clip. Landmarks only;
 * no video or images are ever stored. Picking a movement here also stops reps
 * from being logged to the workout (see LiveScreen).
 */
export default function DebugPanel({
  handleRef,
  movement,
  override,
  detecting,
  onMovementChange,
  onClearOverride,
}: {
  handleRef: RefObject<DebugPanelHandle | null>;
  movement: Movement;
  /** A movement was picked: reps are test-only and not saved to the workout. */
  override: boolean;
  /** Detection is running (camera on, workout counting). */
  detecting: boolean;
  onMovementChange: (movement: Movement) => void;
  /** Back to the workout's own movement and real counting. */
  onClearOverride: () => void;
}) {
  const id = useId();
  const readoutRef = useRef<HTMLParagraphElement>(null);
  const whyRef = useRef<HTMLParagraphElement>(null);
  const [events, setEvents] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<RecordingView>("side");
  const [expectedReps, setExpectedReps] = useState("0");
  const [expectedNoReps, setExpectedNoReps] = useState("0");
  const [note, setNote] = useState("");
  const [clip, setClip] = useState<{ file: File; name: string; frames: number } | null>(null);
  const recorder = usePoseRecorder({ onFull: () => finish() });
  const { tap } = recorder;
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  useImperativeHandle(
    handleRef,
    () => ({
      setReadout: (text) => {
        if (readoutRef.current) readoutRef.current.textContent = text;
      },
      setWhy: (text) => {
        if (whyRef.current) whyRef.current.textContent = text ? `Waiting: ${text}` : "";
      },
      logEvent: (text) => setEvents((prev) => [text, ...prev].slice(0, MAX_EVENTS)),
      tap,
    }),
    [tap],
  );

  const toInt = (value: string) => Math.max(0, Math.floor(Number(value) || 0));

  const record = () => {
    // Recording a clip as a movement means these reps are tests, never logged.
    onMovementChange(movement);
    setClip(null);
    recorder.start();
  };

  /** Stops recording (by hand or at the cap) and prepares the file. */
  const finish = () => {
    recorder.stop();
    const recording = recorder.toRecording({
      movement,
      view,
      expectedReps: toInt(expectedReps),
      expectedNoReps: toInt(expectedNoReps),
      note: note.trim() || undefined,
    });
    const name = `${movement.replace("_", "-")}-${view}-${stamp(new Date())}.json`;
    setClip({
      file: new File([JSON.stringify(recording)], name, { type: "application/json" }),
      name,
      frames: recording.frames.length,
    });
  };

  const { recording } = recorder.state;

  const download = useCallback(() => {
    if (!clip) return;
    const url = URL.createObjectURL(clip.file);
    const link = document.createElement("a");
    link.href = url;
    link.download = clip.name;
    link.click();
    // Not at once: iOS Safari cancels the download if the URL goes away first.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [clip]);

  const share = async () => {
    if (!clip || !navigator.canShare?.({ files: [clip.file] })) return;
    try {
      await navigator.share({ files: [clip.file], title: clip.name });
    } catch {
      // Cancelled by the user: nothing to do.
    }
  };

  const noFrames = clip !== null && clip.frames === 0;

  return (
    <section
      aria-label="Debug"
      className="absolute inset-x-2 top-2 z-30 flex flex-col gap-2 rounded-md bg-scrim p-2 text-caption text-text"
    >
      {override ? (
        <div className="flex items-center justify-between gap-2 rounded-md bg-accent px-2 py-1 text-primary">
          <span>Test mode: reps not saved</span>
          <button
            type="button"
            onClick={onClearOverride}
            disabled={recording}
            className="min-h-8 underline underline-offset-4 disabled:text-surface disabled:no-underline"
          >
            Back to workout
          </button>
        </div>
      ) : null}
      <p ref={readoutRef} aria-live="off" className="break-words" />
      <p ref={whyRef} aria-live="off" className="text-accent" />
      {recording && !detecting ? <p className="text-accent">Paused: no camera frames</p> : null}
      {events.length > 0 ? (
        <ul className="text-secondary">
          {events.map((e, i) => (
            <li key={`${i}-${e}`}>{e}</li>
          ))}
        </ul>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <span className={cn(recording && "text-accent")}>
          {recording ? "Recording" : "Not recording"} · {recorder.state.frames} frames · {recorder.state.seconds} s
        </span>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="min-h-8 px-2 text-accent underline underline-offset-4">
          {open ? "Hide" : "Debug"}
        </button>
      </div>

      {open ? (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <label className={labelClass}>
              Record as
              <select
                value={movement}
                onChange={(e) => onMovementChange(e.target.value as Movement)}
                disabled={recording}
                className={textFieldClass(false, "text-caption")}
              >
                {MOVEMENTS.map((m) => (
                  <option key={m} value={m}>
                    {MOVEMENT_LABEL[m]}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              View
              <select
                value={view}
                onChange={(e) => setView(e.target.value as RecordingView)}
                disabled={recording}
                className={textFieldClass(false, "text-caption")}
              >
                {VIEWS.map((v) => (
                  <option key={v.value} value={v.value}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              Reps you did
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={expectedReps}
                onChange={(e) => setExpectedReps(e.target.value)}
                className={textFieldClass(false, "text-caption")}
              />
            </label>
            <label className={labelClass}>
              No-reps you did
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={expectedNoReps}
                onChange={(e) => setExpectedNoReps(e.target.value)}
                className={textFieldClass(false, "text-caption")}
              />
            </label>
          </div>
          <label className={labelClass} htmlFor={`${id}-note`}>
            Note
            <input
              id={`${id}-note`}
              type="text"
              value={note}
              maxLength={200}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Phone on floor, 2 m away"
              className={textFieldClass(false, "text-caption")}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={recording ? finish : record} className={buttonClass(recording ? "secondary" : "primary")}>
              {recording ? "Stop" : "Record"}
            </button>
            <button type="button" onClick={download} disabled={!clip || noFrames} className={buttonClass("secondary")}>
              Download
            </button>
            {canShare ? (
              <button type="button" onClick={() => void share()} disabled={!clip || noFrames} className={cn(buttonClass("secondary"), "col-span-2")}>
                Share
              </button>
            ) : null}
          </div>
          {noFrames ? <p className="text-accent">No frames recorded</p> : clip ? <p className="break-all text-secondary">{clip.name}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
