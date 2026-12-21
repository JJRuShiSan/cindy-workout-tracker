"use client";

import Link from "next/link";
import { useEffect, useId, useState, type InputHTMLAttributes, type ReactNode, type RefObject } from "react";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff } from "@/components/icons";
import { pillButtonClass } from "@/components/pill-button";
import { textFieldClass } from "@/components/text-field";
import { cn } from "@/lib/utils";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className">;

interface FieldProps extends InputProps {
  label: string;
  error?: string;
  /** Extra control inside the input box, on the right. */
  trailing?: ReactNode;
}

/**
 * Label (16 px) above the Figma input, the error under it (§5.5: accent
 * outline and a caption in `text`). Fields after the first sit 10 px lower.
 */
export function TextField({ label, error, trailing, ...input }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="[&+&]:mt-[10px]">
      <label htmlFor={id} className="block text-body text-text">
        {label}
      </label>
      <div className="relative mt-[3px]">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={textFieldClass(Boolean(error), trailing ? "pr-11" : undefined)}
          {...input}
        />
        {trailing ? <div className="absolute inset-y-0 right-0 flex items-center">{trailing}</div> : null}
      </div>
      {error ? (
        <p id={errorId} className="mt-1.5 text-caption text-text">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Password input with a show/hide eye (tap, not hover). */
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
          className="-mr-0.5 grid size-11 place-items-center rounded-md text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          {visible ? <EyeOff size={22} aria-hidden /> : <Eye size={22} aria-hidden />}
        </button>
      }
    />
  );
}

/** The 233 px pill submit (SIGN IN / SIGN UP); shows `pendingLabel` while the action runs. */
export function SubmitButton({ children, pendingLabel, className }: { children: ReactNode; pendingLabel: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={pillButtonClass("primary", cn("mt-[25px] w-[233px] disabled:bg-primary", className))}>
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

/** Whole-form message (e.g. wrong password), on `primary` inside the card for contrast. Announced to screen readers. */
export function FormMessage({ children, tone = "bad" }: { children?: ReactNode; tone?: "bad" | "neutral" }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className={cn("mt-[14px] rounded-md bg-primary px-3 py-2 text-caption", tone === "bad" ? "text-accent" : "text-text")}
    >
      {children}
    </p>
  );
}

/** "Don't have an account? Sign Up" under the card. */
export function SwitchLine({ question, href, link }: { question: string; href: string; link: string }) {
  return (
    <p className="mt-6 text-center text-body text-text">
      {question}{" "}
      <Link
        href={href}
        className="rounded-md text-accent underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {link}
      </Link>
    </p>
  );
}
