"use client";

import { useIsMutating } from "@tanstack/react-query";
import { Check, CircleAlert, LockKeyhole, LogOut, RotateCw, Volume2, VolumeX } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { cardClass, Eyebrow } from "@/components/dashboard/tile";
import { PillHeading } from "@/components/pill-heading";
import { useSessionUser, useUpdateProfile } from "@/hooks/use-session-user";
import { useSignOut } from "@/hooks/use-sign-out";
import { cn } from "@/lib/utils";
import { useLiveWorkoutStore } from "@/stores/live-workout.store";
import type { UserDto } from "@/types/api";

/** Most characters a name can have (the server's limit). */
const NAME_MAX = 40;
const card = (className?: string) => cardClass(cn("border border-line bg-surface", className));

/**
 * Account: who you are, the workout settings kept on this phone (Sound), the
 * name you're greeted with, and Sign out (asks first). Delete account isn't
 * in v1 (no server endpoint yet).
 */
export function AccountScreen() {
  const user = useSessionUser();

  return (
    <main>
      <PillHeading as="h1" className="mt-6">
        Account
      </PillHeading>
      {user.data ? (
        <AccountBody user={user.data} />
      ) : user.isPending ? (
        <AccountSkeleton />
      ) : (
        <div role="alert" className="px-5 pb-10 pt-8 text-center">
          <p className="text-xl font-bold text-ink-strong">Couldn&apos;t load your account.</p>
          <button
            type="button"
            onClick={() => void user.refetch()}
            className="mx-auto mt-5 flex h-12 items-center gap-2 rounded-full bg-accent px-6 text-base font-bold text-ink-strong active:bg-accent-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
          >
            <RotateCw size={18} strokeWidth={2.25} aria-hidden />
            Try again
          </button>
        </div>
      )}
    </main>
  );
}

function AccountBody({ user }: { user: UserDto }) {
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(id);
  }, [toast]);

  return (
    <>
      <section aria-label="Your account" className="px-5 pb-[22px] pt-6">
        <p className="text-[44px] font-bold leading-[1.02] tracking-[-0.035em] text-ink-strong [overflow-wrap:anywhere]">
          {user.displayName || "Hi there"}
        </p>
        {user.email ? <p className="mt-2 text-[17px] text-ink [overflow-wrap:anywhere]">{user.email}</p> : null}
        <p className="mt-1 text-[15px] text-muted">
          Member since {new Date(user.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
        </p>
      </section>
      <div aria-hidden className="mx-5 h-[3px] rounded-sm bg-night" />

      <SectionTitle>Settings</SectionTitle>
      <div className="space-y-3 px-4">
        <SoundCard />
        <section aria-label="Privacy" className={card("flex-row items-start gap-3")}>
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-sunken text-accent-text">
            <LockKeyhole size={20} strokeWidth={2.2} />
          </span>
          <p className="text-[15px] leading-[1.45] text-ink">
            <b className="mb-0.5 block font-bold text-ink-strong">Video never leaves your phone</b>
            We store your account, your workouts and each rep&apos;s time and movement.
          </p>
        </section>
      </div>

      <div aria-hidden className="mx-5 mt-7 h-[3px] rounded-sm bg-night" />
      <SectionTitle>Profile</SectionTitle>
      <div className="px-4">
        <NameForm saved={user.displayName ?? ""} onSaved={() => setToast("Name saved")} />
      </div>

      <div className="px-4 pb-10 pt-8">
        <SignOut />
      </div>

      {/* Toast: absolute, so it sits over the bottom of the screen (AppShell is relative). */}
      <div role="status" className="pointer-events-none absolute inset-x-4 bottom-5 z-30">
        {toast ? (
          <p className="flex min-h-[52px] items-center gap-2.5 rounded-2xl bg-night px-4 text-base font-medium text-surface shadow-[0_6px_20px_rgba(26,21,27,.2)]">
            <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-success">
              <Check size={14} strokeWidth={3} />
            </span>
            {toast}
          </p>
        ) : null}
      </div>
    </>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="px-5 pb-3 pt-[22px] text-[22px] font-bold tracking-[-0.02em] text-ink-strong">{children}</h2>;
}

/** The same Sound switch as the live screen's ⋯ menu (kept on this phone). */
function SoundCard() {
  const soundOn = useLiveWorkoutStore((s) => s.soundOn);
  const setSoundOn = useLiveWorkoutStore((s) => s.setSoundOn);
  return (
    <section aria-labelledby="during-title" className={card()}>
      <Eyebrow>
        <span id="during-title">During a workout</span>
      </Eyebrow>
      <button
        type="button"
        role="switch"
        aria-checked={soundOn}
        onClick={() => setSoundOn(!soundOn)}
        className="mt-3 flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-sunken px-4 py-2 text-left active:bg-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {soundOn ? <Volume2 size={22} aria-hidden className="shrink-0" /> : <VolumeX size={22} aria-hidden className="shrink-0" />}
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="text-base font-bold text-ink-strong">Sound</span>
          <span className="text-sm text-muted">Tones during the workout</span>
        </span>
        <span aria-hidden className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", soundOn ? "bg-accent" : "bg-line")}>
          <span
            className={cn(
              "absolute top-1 size-5 rounded-full bg-surface shadow transition-[left] motion-reduce:transition-none",
              soundOn ? "left-6" : "left-1",
            )}
          />
        </span>
      </button>
    </section>
  );
}

/** Change the name the app greets you with. Save stays off until something changed. */
function NameForm({ saved, onSaved }: { saved: string; onSaved: () => void }) {
  const id = useId();
  const update = useUpdateProfile();
  const [draft, setDraft] = useState(saved);
  const changed = draft.trim() !== saved;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!changed || update.isPending) return;
    const name = draft.trim();
    update.mutate(
      { displayName: name || null },
      {
        onSuccess: (user) => {
          setDraft(user.displayName ?? "");
          onSaved();
        },
      },
    );
  };

  const failed = update.isError;
  return (
    <form onSubmit={submit} noValidate aria-labelledby={`${id}-title`} className={card()}>
      <Eyebrow>
        <span id={`${id}-title`}>Change your name</span>
      </Eyebrow>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <label htmlFor={`${id}-name`} className="text-[15px] font-medium text-ink-strong">
          Name
        </label>
        <span aria-hidden className="text-sm font-light tabular-nums text-muted">
          {draft.length} / {NAME_MAX}
        </span>
      </div>
      <input
        id={`${id}-name`}
        type="text"
        value={draft}
        maxLength={NAME_MAX}
        autoComplete="given-name"
        placeholder="Your first name"
        aria-invalid={failed || undefined}
        aria-describedby={failed ? `${id}-error` : `${id}-hint`}
        onChange={(e) => {
          setDraft(e.target.value);
          if (failed) update.reset();
        }}
        className={cn(
          "mt-2 h-14 w-full rounded-2xl bg-paper px-4 text-[17px] text-ink-strong outline-none ring-[1.5px] ring-inset ring-line",
          "placeholder:font-light placeholder:text-muted focus-visible:ring-2 focus-visible:ring-accent",
          failed && "ring-2 ring-danger",
        )}
      />
      {failed ? (
        <p id={`${id}-error`} role="alert" className="mt-2.5 flex items-start gap-2 rounded-[14px] bg-danger-tint px-3 py-2.5 text-sm font-medium leading-[1.4] text-danger">
          <CircleAlert size={18} strokeWidth={2.4} aria-hidden className="mt-px shrink-0" />
          Couldn&apos;t save your name. Check your connection and try again.
        </p>
      ) : (
        <p id={`${id}-hint`} className="mt-2 text-sm font-light leading-[1.4] text-muted">
          Leave it empty and we&apos;ll just say &quot;Hi there&quot;.
        </p>
      )}
      <button
        type="submit"
        disabled={!changed || update.isPending}
        className="mt-3.5 h-[52px] w-full rounded-full bg-accent text-[17px] font-bold text-ink-strong transition active:scale-[.98] active:bg-accent-pressed disabled:bg-sunken disabled:text-muted disabled:active:scale-100 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      >
        {update.isPending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}

/**
 * Sign out, after a confirm. Copper normally (nothing is lost); red with a
 * warning when reps from a workout are still waiting to be sent, because
 * signing out now would lose them.
 */
function SignOut() {
  const [open, setOpen] = useState(false);
  const { signOut, pending } = useSignOut();
  // Reps logged but not sent yet (an unsent −1 isn't a rep to lose).
  const unsent = useIsMutating({ predicate: (m) => m.options.mutationKey?.[0] === "reps" && m.options.mutationKey?.[2] === "log" });

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="flex h-14 w-full items-center justify-center gap-2.5 rounded-full text-[17px] font-bold text-ink-strong ring-2 ring-inset ring-night active:bg-sunken focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent"
      >
        <LogOut size={22} aria-hidden />
        Sign out
      </button>
      <ConfirmSheet
        open={open}
        onOpenChange={setOpen}
        title="Sign out?"
        description={
          unsent > 0
            ? `${unsent} ${unsent === 1 ? "rep hasn't" : "reps haven't"} been saved yet. Signing out now loses ${unsent === 1 ? "it" : "them"}.`
            : "Your workouts stay saved. Sign in again to see them."
        }
        confirmLabel={pending ? "Signing out…" : "Sign out"}
        tone={unsent > 0 ? "danger" : "accent"}
        busy={pending}
        onConfirm={() => void signOut()}
      />
    </>
  );
}

/** Blocks shaped like the name and the cards while the account loads. */
function AccountSkeleton() {
  const block = "bg-sunken motion-safe:animate-pulse";
  return (
    <div aria-busy="true" aria-label="Loading your account" className="pb-10">
      <div className="space-y-2.5 px-5 pb-[22px] pt-6">
        <div className={cn(block, "h-11 w-40 rounded-xl")} />
        <div className={cn(block, "h-4 w-52 rounded-lg")} />
        <div className={cn(block, "h-4 w-44 rounded-lg")} />
      </div>
      <div className="space-y-3 px-4 pt-6">
        <div className={cn(block, "h-[124px] rounded-3xl")} />
        <div className={cn(block, "h-[100px] rounded-3xl")} />
        <div className={cn(block, "h-[220px] rounded-3xl")} />
      </div>
    </div>
  );
}
