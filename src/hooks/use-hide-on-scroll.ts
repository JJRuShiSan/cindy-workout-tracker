"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** Scroll distance (px) in one direction before the bar hides or comes back. */
const TRAVEL_PX = 12;

/**
 * Hide-on-scroll-down, show-on-scroll-up for a bar at the top of a scroll
 * container. Never hides within `topPx` of the top, or when the user prefers
 * reduced motion. Scroll positions live in refs; only `hidden` is state.
 */
export function useHideOnScroll(scrollerRef: RefObject<HTMLElement | null>, topPx: number) {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const travel = useRef(0);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const update = () => {
      frame = 0;
      // Ignore iOS bounce past either end.
      const y = Math.min(Math.max(scroller.scrollTop, 0), scroller.scrollHeight - scroller.clientHeight);
      const dy = y - lastY.current;
      lastY.current = y;
      if (reducedMotion.matches || y <= topPx) {
        travel.current = 0;
        setHidden(false);
        return;
      }
      // Keep adding while the direction holds; start again when it flips.
      travel.current = Math.sign(dy) === Math.sign(travel.current) ? travel.current + dy : dy;
      if (travel.current > TRAVEL_PX) setHidden(true);
      else if (travel.current < -TRAVEL_PX) setHidden(false);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [scrollerRef, topPx]);

  return { hidden, show: () => setHidden(false) };
}
