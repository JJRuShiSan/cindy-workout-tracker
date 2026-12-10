"use client";

import { useEffect, useId, useRef, useState } from "react";
import { pillButtonClass } from "@/components/pill-button";
import { ScreenHeader, SectionTitle } from "@/components/screen-parts";
import { SignOutSheet } from "@/components/sign-out-sheet";
import { useSessionUser, useUpdateProfile } from "@/hooks/use-session-user";
import { cn } from "@/lib/utils";
import type { UserDto } from "@/types/api";

/** Most characters a name can have (the server's limit). */
const NAME_MAX = 40;

/**
 * Profile Settings (docs/design/profile.png): who you are, change your name,
 * and Sign out (asks first). Measurements follow the Figma frame (402 px wide).
 */
export function AccountScreen() {
  const user = useSessionUser();

  return (
    <main className="px-6 pb-10">
      <ScreenHeader title="Profile Settings" />
      {user.data ? (
        <AccountBody user={user.data} />
      ) : user.isPending ? (
        <AccountSkeleton />
      ) : (
        <div role="alert" className="pt-10 text-center">
          <p className="text-h2 text-text">Couldn&apos;t load your profile.</p>
          <button type="button" onClick={() => void user.refetch()} className={pillButtonClass("primary", "mt-6 w-[233px]")}>
            Try again
          </button>
        </div>
      )}
    </main>
  );
}

function AccountBody({ user }: { user: UserDto }) {
  // `key` makes a second save within 3 s restart the timer and be announced again.
  const [toast, setToast] = useState<{ text: string; key: number } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(id);
  }, [toast]);

  return (
    <>
      <section aria-label="Your account" className="mt-[43px] flex min-h-[128px] flex-col justify-center gap-2 rounded-md bg-accent-tint px-6 py-4 text-text">
        <p className="text-display wrap-anywhere">{user.displayName || "Hi there"}</p>
        {user.email ? <p className="text-body wrap-anywhere">{user.email}</p> : null}
      </section>

      <SectionTitle id="name-title" className="mt-px h-[79px] pl-[3px] pt-0">
        Change Your Name
      </SectionTitle>
      <NameForm labelledBy="name-title" onSaved={() => setToast({ text: "Name saved", key: Date.now() })} />

      <SignOut />

      {/* Toast: absolute, just above the tab bar (AppShell is relative). */}
      <div role="status" className="pointer-events-none absolute inset-x-6 bottom-[calc(94px+env(safe-area-inset-bottom)+12px)] z-20">
        {toast ? (
          <p key={toast.key} className="flex min-h-[45px] items-center rounded-md bg-surface px-4 text-body text-text">
            {toast.text}
          </p>
        ) : null}
      </div>
    </>
  );
}

/**
 * Change the name the app greets you with. The field starts empty (the card
 * above shows the current name); Save with nothing typed asks for a name.
 */
function NameForm({ labelledBy, onSaved }: { labelledBy: string; onSaved: () => void }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const update = useUpdateProfile();
  const [draft, setDraft] = useState("");
  const [empty, setEmpty] = useState(false);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (update.isPending) return;
    const name = draft.trim();
    if (!name) {
      setEmpty(true);
      inputRef.current?.focus();
      return;
    }
    update.mutate(
      { displayName: name },
      {
        onSuccess: () => {
          // Keep anything typed while it was saving.
          setDraft((d) => (d.trim() === name ? "" : d));
          onSaved();
        },
      },
    );
  };

  const failed = update.isError || empty;
  return (
    <form onSubmit={submit} noValidate aria-labelledby={labelledBy} className="mt-1 rounded-md bg-surface px-[22px] pb-[17px] pt-[10px]">
      <label htmlFor={`${id}-name`} className="block text-body text-text">
        New Username
      </label>
      <input
        ref={inputRef}
        id={`${id}-name`}
        type="text"
        value={draft}
        maxLength={NAME_MAX}
        autoComplete="given-name"
        placeholder="Name"
        aria-invalid={failed || undefined}
        aria-describedby={failed ? `${id}-error` : undefined}
        onChange={(e) => {
          setDraft(e.target.value);
          setEmpty(false);
          if (update.isError) update.reset();
        }}
        className={cn(
          "mt-[3px] h-10 w-full rounded-md bg-secondary px-[14px] text-body text-primary outline-hidden placeholder:text-surface",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          failed && "outline-2 outline-offset-2 outline-accent",
        )}
      />
      {failed ? (
        <p id={`${id}-error`} role="alert" className="mt-3 text-caption text-text">
          {empty ? "Type your new name first." : "Couldn't save your name. Check your connection and try again."}
        </p>
      ) : null}
      <button type="submit" aria-disabled={update.isPending || undefined} className={pillButtonClass("primary", "mt-[14px] w-[233px] aria-disabled:bg-primary aria-disabled:text-secondary")}>
        {update.isPending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}

/** Sign out, after a confirm (the shared sheet). */
function SignOut() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={pillButtonClass("primary", "mt-[136px] w-[233px]")}
      >
        Sign out
      </button>
      <SignOutSheet open={open} onOpenChange={setOpen} returnFocusRef={buttonRef} />
    </>
  );
}

/** Blocks shaped like the cards while the profile loads. */
function AccountSkeleton() {
  const block = "rounded-md bg-surface motion-safe:animate-pulse";
  return (
    <div aria-busy="true" aria-label="Loading your profile">
      <div className={cn(block, "mt-[43px] h-[128px]")} />
      <div className={cn(block, "mt-[84px] h-[153px]")} />
    </div>
  );
}
