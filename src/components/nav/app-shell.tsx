"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BOTTOM_NAV_PADDING, BottomNav } from "./bottom-nav";

/**
 * Signed-in screens outside the live flow: one scroll area plus the bottom
 * tab bar over it. The outer div is `relative` so the tab bar, toasts and confirm sheets
 * (which use `absolute`) cover the screen without scrolling with the page.
 * Keep everything between them and this div unpositioned, or they would be
 * trapped inside the scroll area. The scroll area is a column, so a page
 * footer (`mt-auto`) sits at the bottom even when the page is short.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // The scroll area outlives page changes inside this layout; start each page at the top.
  useEffect(() => {
    scrollerRef.current?.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="relative h-full">
      <div ref={scrollerRef} className={cn("flex h-full flex-col overflow-y-auto overscroll-contain pt-[env(safe-area-inset-top)]", BOTTOM_NAV_PADDING)}>
        {children}
      </div>
      <BottomNav />
    </div>
  );
}
