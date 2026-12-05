"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { LogoMark, Wordmark } from "@/components/brand/logo";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";
import { useWorkouts } from "@/hooks/use-workouts";
import { RECENT_WORKOUT_LIMIT } from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import { NavMenu } from "./nav-menu";

/** Bar height without the safe area. It never hides closer than this to the top. */
const BAR_PX = 64;

/**
 * Dark top navbar: logo on the left, Menu button on the right. It slides away
 * when scrolling down and comes back when scrolling up, and always stays while
 * the menu is open or focus is inside it.
 *
 * The menu is a disclosure (a button that shows a list of links), not an ARIA
 * menu: Escape or tapping outside closes it and focus goes back to the button.
 */
export function TopNav({ scrollerRef }: { scrollerRef: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(false);
  const { hidden, show } = useHideOnScroll(scrollerRef, BAR_PX);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const menuId = useId();
  // Start loading the recent workouts now, so the menu knows at once whether to offer Start or Resume.
  useWorkouts({ limit: RECENT_WORKOUT_LIMIT });

  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLElement>("a, button")?.focus();
  }, [open]);

  const close = (returnFocus: boolean) => {
    setOpen(false);
    // The page may have scrolled under the menu; don't let the bar vanish the moment it closes.
    show();
    if (returnFocus) buttonRef.current?.focus();
  };

  return (
    <header
      onFocus={show}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) close(true);
      }}
      className={cn(
        "sticky top-0 z-30 bg-night pt-[env(safe-area-inset-top)]",
        "transition-transform duration-200 ease-out motion-reduce:transition-none",
        hidden && !open && "-translate-y-full",
      )}
    >
      <div className="flex h-16 items-center justify-between pl-4 pr-3">
        <Link
          href="/dashboard"
          aria-label="CindyTracker, go to Dashboard"
          className="flex min-h-11 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night"
        >
          <LogoMark size="sm" />
          <Wordmark className="text-xl" />
        </Link>
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            "flex h-11 items-center gap-2 rounded-full pl-4 pr-3.5 text-[15px] font-medium",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night focus-visible:ring-offset-2 focus-visible:ring-offset-night",
            open
              ? "bg-surface text-ink-strong"
              : "text-surface ring-[1.5px] ring-inset ring-white/25 active:bg-white/10",
          )}
        >
          {open ? "Close" : "Menu"}
          {open ? <X size={20} strokeWidth={2.25} aria-hidden /> : <Menu size={20} strokeWidth={2.25} aria-hidden />}
        </button>
      </div>

      {open ? (
        <>
          {/* Covers the page under the bar; tapping it closes the menu. */}
          <div aria-hidden className="absolute inset-x-0 top-full h-[100dvh] touch-none bg-ink/40" onClick={() => close(true)} />
          <NavMenu
            ref={menuRef}
            id={menuId}
            onNavigate={() => setOpen(false)}
            onBlur={(e) => {
              const next = e.relatedTarget as Node | null;
              if (next && !e.currentTarget.contains(next) && next !== buttonRef.current) close(false);
            }}
          />
        </>
      ) : null}
    </header>
  );
}
