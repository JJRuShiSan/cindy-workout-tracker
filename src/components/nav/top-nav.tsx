"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { LogoMark, Wordmark } from "@/components/brand/logo";
import { SignOutSheet } from "@/components/sign-out-sheet";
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
 *
 * With `center` (the start screen's workout tabs) the bar is compact: logo
 * mark without the wordmark, and an icon-only Menu button, so the tabs fit on
 * a 360 px phone. Without `scrollerRef` it never hides.
 */
export function TopNav({ scrollerRef, center }: { scrollerRef?: RefObject<HTMLElement | null>; center?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const noScroller = useRef<HTMLElement>(null);
  const { hidden, show } = useHideOnScroll(scrollerRef ?? noScroller, BAR_PX);
  const compact = center !== undefined;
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
    <>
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
        <div className={cn("flex h-16 items-center justify-between", compact ? "gap-2 px-3" : "pl-4 pr-3")}>
          <Link
            href="/dashboard"
            aria-label="CindyTracker, go to Dashboard"
            className="flex min-h-11 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night"
          >
            <LogoMark size="sm" />
            {compact ? null : <Wordmark className="text-xl" />}
          </Link>
          {compact ? <div className="flex min-w-0 flex-1 justify-center">{center}</div> : null}
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={compact ? (open ? "Close menu" : "Menu") : undefined}
            onClick={() => setOpen((v) => !v)}
            className={cn(
              "flex h-11 shrink-0 items-center gap-2 rounded-full text-[15px] font-medium",
              compact ? "w-11 justify-center" : "pl-4 pr-3.5",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night focus-visible:ring-offset-2 focus-visible:ring-offset-night",
              open
                ? "bg-surface text-ink-strong"
                : "text-surface ring-[1.5px] ring-inset ring-white/25 active:bg-white/10",
            )}
          >
            {compact ? null : open ? "Close" : "Menu"}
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
              onSignOut={() => {
                close(false);
                setConfirmSignOut(true);
              }}
              onBlur={(e) => {
                const next = e.relatedTarget as Node | null;
                if (next && !e.currentTarget.contains(next) && next !== buttonRef.current) close(false);
              }}
            />
          </>
        ) : null}
      </header>
      {/* Outside the sticky header, so the sheet covers the screen. */}
      <SignOutSheet open={confirmSignOut} onOpenChange={setConfirmSignOut} returnFocusRef={buttonRef} />
    </>
  );
}
