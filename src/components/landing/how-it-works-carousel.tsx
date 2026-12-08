"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Slide } from "./content";
import { PhoneShot } from "./phone-shot";

/** Side cards: how far they sit from the centre (% of a card's width), their size and dimming. */
const SIDE_SHIFT = 58;
const SIDE_SCALE = 0.8;
const SIDE_DIM = 0.55;
/** Cards further out (two steps away) keep sliding and shrinking, then fade out. */
const FAR_SHIFT = 30;
const FAR_SCALE_STEP = 0.18;
const FAR_SCALE_MIN = 0.62;
const FADE_FROM = 1.2;
const FADE_RATE = 2.5;
/** A swipe past this many px (or a quick flick) moves one card. */
const SWIPE_PX = 40;
const FLICK_PX_PER_MS = 0.5;

/** Circular distance of card `i` from the active one: −2..2 for 5 cards. */
function offsetOf(i: number, active: number, n: number): number {
  let o = (((i - active) % n) + n) % n;
  if (o > n / 2) o -= n;
  return o;
}

/**
 * Looping "coverflow" carousel: the active screenshot in front, its
 * neighbours smaller, dimmed and behind. Swipe, tap a side card, use the
 * arrows or dots, or the arrow keys. No autoplay, so captions can be read.
 * Only the active index is React state; during a drag the cards' styles are
 * written straight from refs, so following the finger doesn't re-render.
 */
export function HowItWorksCarousel({ slides, labelledBy }: { slides: readonly Slide[]; labelledBy: string }) {
  const n = slides.length;
  const [active, setActive] = useState(0);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const dims = useRef<(HTMLDivElement | null)[]>([]);
  /** Last position of each card, to spot a wrap round the back (no animation then). */
  const positions = useRef<number[]>([]);
  const drag = useRef<{ id: number; x: number; y: number; t: number; dx: number; axis: "x" | "y" | null } | null>(null);
  /** True right after a swipe, so the click that ends it doesn't also pick a card. */
  const swiped = useRef(false);

  const go = (i: number) => setActive(((i % n) + n) % n);
  /** Relative moves use the latest index, so quick repeat taps all count. */
  const step = (by: number) => setActive((a) => (((a + by) % n) + n) % n);

  /** Place every card for a drag of `shift` cards (0 when at rest). */
  const layout = (shift: number) => {
    cards.current.forEach((card, i) => {
      if (!card) return;
      const p = offsetOf(i, active, n) + shift;
      const a = Math.abs(p);
      const x = a <= 1 ? p * SIDE_SHIFT : Math.sign(p) * (SIDE_SHIFT + (a - 1) * FAR_SHIFT);
      const scale = a <= 1 ? 1 - (1 - SIDE_SCALE) * a : Math.max(FAR_SCALE_MIN, SIDE_SCALE - (a - 1) * FAR_SCALE_STEP);
      // First placement (after hydration) or a wrap round the back: no animation.
      const last = positions.current[i];
      const jump = last === undefined || Math.abs(p - last) > 1.5;
      const still = shift !== 0 || jump;
      card.style.transition = still ? "none" : "";
      card.style.transform = `translateX(-50%) translateX(${x}%) scale(${scale})`;
      card.style.opacity = String(a <= FADE_FROM ? 1 : Math.max(0, 1 - (a - FADE_FROM) * FADE_RATE));
      // Faded-out cards must not catch taps.
      card.style.pointerEvents = a > FADE_FROM ? "none" : "";
      card.style.zIndex = String(100 - Math.round(a * 10));
      const dim = dims.current[i];
      if (dim) {
        dim.style.transition = still ? "none" : "";
        dim.style.opacity = String(Math.min(a, 1) * SIDE_DIM);
      }
      positions.current[i] = p;
    });
  };

  useEffect(() => {
    layout(0);
    // layout only reads refs and `active`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const cardStep = () => (cards.current[0]?.offsetWidth ?? 1) * (SIDE_SHIFT / 100);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    // One pointer at a time: a second finger doesn't restart the drag.
    if (drag.current) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, axis: null };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    // Mouse released outside before the drag locked: drop it, so hovering doesn't drag.
    if (e.pointerType === "mouse" && e.buttons === 0) return endDrag(e);
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (!d.axis && (Math.abs(mx) > 6 || Math.abs(my) > 6)) {
      d.axis = Math.abs(mx) > Math.abs(my) ? "x" : "y";
      if (d.axis === "x") e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.axis !== "x") return;
    d.dx = mx;
    swiped.current = true;
    layout(Math.max(-1, Math.min(1, mx / cardStep())));
  };
  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    if (d.axis !== "x") return;
    const fast = Math.abs(d.dx) / Math.max(1, performance.now() - d.t) > FLICK_PX_PER_MS;
    if (Math.abs(d.dx) > SWIPE_PX || fast) step(d.dx < 0 ? 1 : -1);
    else layout(0);
    setTimeout(() => (swiped.current = false), 0);
  };

  const dotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const by = e.key === "ArrowLeft" ? -1 : 1;
    const dot = dotRefs.current.indexOf(e.target as HTMLButtonElement);
    if (dot === -1) return step(by);
    // On a dot: move focus with the selection, like a tab list.
    const next = (((dot + by) % n) + n) % n;
    go(next);
    dotRefs.current[next]?.focus();
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-labelledby={labelledBy} onKeyDown={onKeyDown} className="flex min-h-0 flex-1 flex-col tiny:flex-none sideways:flex-none">
      <div
        className="relative mt-6 min-h-0 flex-1 touch-pan-y tiny:h-[300px] tiny:flex-none sideways:h-[300px] sideways:flex-none touch-pinch-zoom select-none short:mt-4"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        {slides.map((s, i) => {
          const isActive = i === active;
          return (
            <div
              key={s.src}
              ref={(el) => {
                cards.current[i] = el;
              }}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}: ${s.title}`}
              aria-hidden={!isActive}
              onClick={() => {
                if (!swiped.current && !isActive) go(i);
              }}
              className={cn(
                "absolute left-1/2 top-0 h-full will-change-transform motion-safe:transition-[transform,opacity] motion-safe:duration-[420ms] motion-safe:ease-[cubic-bezier(.22,.8,.24,1)]",
                !isActive && "cursor-pointer",
              )}
              // Before the effect runs (server render): stack every card in the centre, only the first visible.
              style={{ transform: "translateX(-50%)", opacity: i === 0 ? 1 : 0 }}
            >
              <PhoneShot src={s.src} alt={s.alt} className="h-full">
                {s.callout && (
                  <div
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute rounded-[10px] border-[2.5px] border-accent opacity-0 motion-safe:transition-opacity motion-safe:delay-200",
                      isActive && "opacity-100",
                    )}
                    style={{ left: `${s.callout.left}%`, top: `${s.callout.top}%`, width: `${s.callout.width}%`, height: `${s.callout.height}%` }}
                  >
                    <span className="absolute -right-0.5 top-[calc(100%+6px)] whitespace-nowrap rounded-full bg-accent px-2.5 py-1 text-[12px] font-bold text-ink-strong shadow-[0_2px_6px_rgba(0,0,0,0.18)]">
                      {s.callout.label}
                    </span>
                  </div>
                )}
              </PhoneShot>
              <div
                ref={(el) => {
                  dims.current[i] = el;
                }}
                className="pointer-events-none absolute inset-0 rounded-[30px] bg-night opacity-0 motion-safe:transition-opacity motion-safe:duration-[420ms] motion-safe:ease-[cubic-bezier(.22,.8,.24,1)]"
              />
            </div>
          );
        })}
      </div>

      {/* Every caption sits in the same grid cell, so the box is always as tall as the longest one
          and the cards don't resize between slides. Hidden ones are `invisible` (not read out). */}
      <div aria-live="polite" className="mt-5 grid px-6 text-center short:mt-3.5">
        {slides.map((s, i) => (
          <div key={s.src} className={cn("[grid-area:1/1]", i !== active && "invisible")}>
            <p className="sr-only">
              {i + 1} of {n}
            </p>
            <h3 className="text-[20px] font-bold leading-snug tracking-[-0.01em] text-surface short:text-[18px]">{s.title}</h3>
            <p className="mx-auto mt-1 max-w-[34ch] text-balance text-[15px] font-light leading-[1.45] text-night-muted">{s.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-center gap-3 px-6 short:mt-1.5">
        <ArrowButton label="Previous screen" onClick={() => step(-1)}>
          <ChevronLeft size={22} strokeWidth={2.25} aria-hidden />
        </ArrowButton>
        <div className="flex items-center">
          {slides.map((s, i) => (
            <button
              key={s.src}
              type="button"
              aria-label={`Show ${i + 1}: ${s.title}`}
              aria-current={i === active ? "true" : undefined}
              ref={(el) => {
                dotRefs.current[i] = el;
              }}
              onClick={() => go(i)}
              className="grid h-11 w-6 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night"
            >
              <span
                className={cn(
                  "block h-2 rounded-full motion-safe:transition-[width,background-color] motion-safe:duration-[250ms]",
                  i === active ? "w-5 bg-accent-on-night" : "w-2 bg-white/30",
                )}
              />
            </button>
          ))}
        </div>
        <ArrowButton label="Next screen" onClick={() => step(1)}>
          <ChevronRight size={22} strokeWidth={2.25} aria-hidden />
        </ArrowButton>
      </div>
    </div>
  );
}

function ArrowButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-12 place-items-center rounded-full text-surface ring-[1.5px] ring-inset ring-white/25 active:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night"
    >
      {children}
    </button>
  );
}
