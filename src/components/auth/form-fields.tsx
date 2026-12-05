"use client";

import { Eye, EyeOff } from "lucide-react";
import { useEffect, useId, useState, type InputHTMLAttributes, type ReactNode, type RefObject } from "react";
import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/button";
import { cn } from "@/lib/utils";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className">;

interface FieldProps extends InputProps {
  label: string;
  /** Short note on the right of the label (e.g. "Optional"). */
  note?: string;
  /** Help under the field. An error replaces it. */
  hint?: string;
  error?: string;
  /** Extra control inside the input box, on the right. */
  trailing?: ReactNode;
}

/**
 * Labelled input for the dark (`night`) auth screens: label above, field,
 * then hint or error under it. 17px text so iOS doesn't zoom on focus.
 */
export function TextField({ label, note, hint, error, trailing, ...input }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const noteId = `${id}-note`;
  const hintId = `${id}-hint`;
  const below = error ? errorId : hint ? hintId : undefined;
  const describedBy = [note && noteId, below].filter(Boolean).join(" ") || undefined;
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[15px] font-medium text-surface">
          {label}
        </label>
        {note && (
          <span id={noteId} className="text-[14px] font-light text-night-muted">
            {note}
          </span>
        )}
      </div>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-14 w-full rounded-2xl bg-surface px-4 text-[17px] text-ink-strong outline-none transition motion-reduce:transition-none",
            "placeholder:font-light placeholder:text-muted",
            error ? "ring-2 ring-danger-on-night" : undefined,
            "focus-visible:ring-2 focus-visible:ring-accent",
            trailing ? "pr-14" : undefined,
          )}
          {...input}
        />
        {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
      </div>
      {error ? (
        <p id={errorId} className="text-[14px] font-medium text-danger-on-night">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-[14px] font-light text-night-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Password input with a show/hide button (tap, not hover). */
export function PasswordField(props: Omit<FieldProps, "type" | "trailing">) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={`Show ${props.label.toLowerCase()}`}
          aria-pressed={visible}
          className="grid size-12 place-items-center rounded-xl text-muted active:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {visible ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
        </button>
      }
    />
  );
}

/** Primary submit button (shared button look, on `night`); shows `pendingLabel` while the action runs. */
export function SubmitButton({ children, pendingLabel }: { children: ReactNode; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={buttonClass("primary", "night")}>
      {pending ? pendingLabel : children}
    </button>
  );
}

/**
 * After a submit comes back with field errors, move focus to the first
 * invalid field so keyboard and screen-reader users land on the problem
 * (its error is read out through aria-describedby).
 */
export function useFocusFirstInvalid(form: RefObject<HTMLFormElement | null>, state: unknown) {
  useEffect(() => {
    form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [form, state]);
}

/** Whole-form message (e.g. wrong password). Announced to screen readers. */
export function FormMessage({ children, tone = "bad" }: { children?: ReactNode; tone?: "bad" | "neutral" }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className={cn(
        "rounded-2xl px-4 py-3 text-[15px]",
        tone === "bad" ? "bg-danger-tint text-danger" : "bg-sunken text-ink",
      )}
    >
      {children}
    </p>
  );
}
