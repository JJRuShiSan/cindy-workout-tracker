"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Play, UserRound, type IconComponent } from "@/components/icons";
import { cn } from "@/lib/utils";

/** Navbar height without the safe area (design system §3). Pages pad their bottom by this. */
export const BOTTOM_NAV_PADDING = "pb-[calc(94px+env(safe-area-inset-bottom))]";

/**
 * Each glyph is drawn at the size that matches the Figma tab bar (the three
 * Material glyphs fill their boxes differently); the box stays 28 px so the
 * labels line up.
 */
const TABS: { href: string; label: string; Icon: IconComponent; iconSize: number; match: (path: string) => boolean }[] = [
  {
    href: "/dashboard",
    label: "Home",
    Icon: House,
    iconSize: 28,
    // History lives on Home; old /history links redirect there. A workout's summary belongs to Home too.
    match: (p) => p === "/dashboard" || p === "/history" || p.startsWith("/workouts/"),
  },
  { href: "/start", label: "Start", Icon: Play, iconSize: 32, match: (p) => p === "/start" },
  { href: "/account", label: "Profile", Icon: UserRound, iconSize: 25, match: (p) => p === "/account" },
];

/**
 * Bottom tab bar (design system §5.4): pinned to the bottom of the app column,
 * `primary` with a 1 px `accent` line on top, three evenly spaced tabs. The
 * current tab is `accent`, the others `secondary`. `locked` makes the tabs
 * untappable without hiding them. Its parent must be
 * `relative`; the page scrolling above it pads its bottom with
 * BOTTOM_NAV_PADDING so nothing ends up hidden under the bar.
 */
export function BottomNav({ locked = false }: { locked?: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="absolute inset-x-0 bottom-0 z-30 bg-primary pb-[env(safe-area-inset-bottom)]">
      <div aria-hidden className="mx-3 h-px bg-accent" />
      <ul className="flex h-[93px] items-center px-5 pb-[3px]">
        {TABS.map(({ href, label, Icon, iconSize, match }) => {
          const current = match(pathname);
          return (
            <li key={href} className="flex flex-1 justify-center">
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                // Locked: visible but not tappable (e.g. while a workout is about to start).
                aria-disabled={locked || undefined}
                tabIndex={locked ? -1 : undefined}
                onClick={locked ? (e) => e.preventDefault() : undefined}
                className={cn(
                  "flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-md px-3 py-1 text-caption",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  current ? "text-accent" : "text-secondary",
                  locked && "pointer-events-none",
                )}
              >
                <span className="flex size-7 items-center justify-center">
                  <Icon size={iconSize} className="shrink-0" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
