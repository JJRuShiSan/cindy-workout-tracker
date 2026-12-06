"use client";

import { History, House, LogOut, Play, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { FocusEvent, Ref } from "react";
import { logout } from "@/app/(auth)/actions";
import { useCountdown } from "@/hooks/use-countdown";
import { useSessionUser } from "@/hooks/use-session-user";
import { useSignOut } from "@/hooks/use-sign-out";
import { useWorkout } from "@/hooks/use-workout";
import { useWorkouts } from "@/hooks/use-workouts";
import { findOpenWorkout, RECENT_WORKOUT_LIMIT } from "@/lib/dashboard";
import { cn, formatClock } from "@/lib/utils";
import type { WorkoutDto } from "@/types/api";

interface NavMenuProps {
  ref: Ref<HTMLElement>;
  id: string;
  onNavigate: () => void;
  onBlur: (e: FocusEvent<HTMLElement>) => void;
}

const itemClass = (current: boolean) =>
  cn(
    "relative flex min-h-[52px] w-full items-center gap-3.5 rounded-[14px] px-3.5 text-[17px] text-ink active:bg-sunken",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
    current
      ? "bg-sunken font-bold text-ink-strong before:absolute before:inset-y-3 before:left-0 before:w-1 before:rounded-r before:bg-accent"
      : "font-medium",
  );

/** The navbar's dropdown: who is signed in, the main places, and Sign out. */
export function NavMenu({ ref, id, onNavigate, onBlur }: NavMenuProps) {
  const { signOut, pending: signingOut } = useSignOut();
  const pathname = usePathname();
  const user = useSessionUser().data;
  // Same query as the dashboard; TopNav starts it on page load so it is usually ready.
  const recent = useWorkouts({ limit: RECENT_WORKOUT_LIMIT });
  const openWorkout = findOpenWorkout(recent.data ?? []);

  const item = (href: string, label: string, Icon: LucideIcon) => {
    const current = pathname === href;
    return (
      <li>
        <Link href={href} onClick={onNavigate} aria-current={current ? "page" : undefined} className={itemClass(current)}>
          <Icon size={22} aria-hidden />
          {label}
        </Link>
      </li>
    );
  };

  return (
    <nav
      ref={ref}
      id={id}
      aria-label="Main"
      // Focusable, so a tap on its plain text keeps focus (and Escape) inside the menu.
      tabIndex={-1}
      onBlur={onBlur}
      className="absolute right-3 top-[calc(100%+8px)] w-[280px] max-w-[calc(100%-24px)] rounded-[22px] border-2 border-night bg-surface p-2 outline-none shadow-[0_16px_40px_rgba(26,21,27,0.28)] motion-safe:animate-drop"
    >
      {user ? (
        <div className="px-3.5 pb-2 pt-2.5 text-[13px] text-muted">
          <p className="truncate text-[15px] font-bold text-ink">{user.displayName ?? "Signed in"}</p>
          <p className="truncate">{user.email}</p>
        </div>
      ) : null}
      <hr className="mx-2 my-1.5 border-line" />
      <ul>
        {item("/dashboard", "Dashboard", House)}
        {recent.isPending ? (
          // Holds the slot so Start doesn't turn into Resume under a finger.
          <li aria-hidden className="h-[52px]" />
        ) : openWorkout ? (
          <OpenWorkoutItem workout={openWorkout} onNavigate={onNavigate} />
        ) : (
          item("/start", "Start Cindy", Play)
        )}
        {item("/history", "History", History)}
        {item("/account", "Account", UserRound)}
      </ul>
      <hr className="mx-2 my-1.5 border-line" />
      {/* Posts the server action before JS loads; after that, signs out and reloads fresh. */}
      <form
        action={logout}
        onSubmit={(event) => {
          event.preventDefault();
          void signOut();
        }}
      >
        <button type="submit" disabled={signingOut} className={cn(itemClass(false), "text-muted")}>
          <LogOut size={22} aria-hidden />
          Sign out
        </button>
      </form>
    </nav>
  );
}

/** Takes Start's place while a workout is open: back to it, with the time left. */
function OpenWorkoutItem({ workout, onNavigate }: { workout: WorkoutDto; onNavigate: () => void }) {
  const { startedAtMs } = useWorkout(workout.id);
  const { secondsLeft, isOver } = useCountdown(startedAtMs, workout.timeCapSeconds);
  const live = workout.status === "in_progress";
  const href = live ? `/workouts/${workout.id}/live` : "/start";

  return (
    <li>
      <Link href={href} onClick={onNavigate} className={itemClass(false)}>
        <span aria-hidden className="mx-1.5 size-2.5 shrink-0 rounded-full bg-accent motion-safe:animate-blink" />
        {live ? "Resume workout" : "Continue setup"}
        {live && startedAtMs !== null ? (
          <span className="ml-auto text-[13px] font-bold tabular-nums text-accent-text">
            {isOver ? "Time's up" : `${formatClock(secondsLeft)} left`}
          </span>
        ) : null}
      </Link>
    </li>
  );
}
