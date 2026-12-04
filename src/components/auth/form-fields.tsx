"use client";

import { Eye, EyeOff } from "lucide-react";
import { useEffect, useId, useState, type InputHTMLAttributes, type ReactNode, type RefObject } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className">;

interface FieldProps extends InputProps {
  label: string;
  /** Shown under the label (e.g. "Optional"). */
  note?: string;
  error?: string;
  /** Extra control inside the input box, on the right. */
  trailing?: ReactNode;
}

/** Labelled input with an inline error. 17px text so iOS doesn't zoom on focus. */
export function TextField({ label, note, error, trailing, ...input }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const noteId = `${id}-note`;
  const describedBy = [note && noteId, error && errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <label htmlFor={id} className="font-medium text-ink">
          {label}
        </label>
        {note && (
          <span id={noteId} className="font-light text-muted">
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
            "h-14 w-full rounded-2xl border bg-surface px-4 text-[17px] text-ink-strong outline-none transition",
            "placeholder:font-light placeholder:text-muted/70",
            "focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30",
            error ? "border-danger" : "border-line",
            trailing ? "pr-14" : undefined,
          )}
          {...input}
        />
        {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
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
          aria-label="Show password"
          aria-pressed={visible}
          className="grid size-12 place-items-center rounded-xl text-muted active:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {visible ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
        </button>
      }
    />
  );
}

/** Primary submit button; shows `pendingLabel` while the action runs. */
export function SubmitButton({ children, pendingLabel }: { children: ReactNode; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-16 w-full items-center justify-center rounded-[20px] bg-accent text-lg font-bold tracking-[-0.01em] text-ink-strong transition active:scale-[.98] active:bg-accent-pressed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper motion-reduce:active:scale-100"
    >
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
