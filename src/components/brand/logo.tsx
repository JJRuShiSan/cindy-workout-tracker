import Image from "next/image";
import { cn } from "@/lib/utils";
import logo from "./logo.svg";

const MARK_SIZES = {
  sm: "size-10 rounded-xl",
  md: "size-14 rounded-2xl",
  lg: "size-24 rounded-[28px]",
} as const;

/**
 * The CindyTracker logo (the copper C with the athlete), as a rounded tile.
 * Every screen uses this component. Imported, so the build gives the file a
 * hashed name and it can be cached for good. Decorative: the wordmark next to
 * it carries the name. The browser icons are separate files in `src/app`
 * (favicon.ico, icon.svg, apple-icon.png).
 */
export function LogoMark({
  size,
  className,
  preload,
}: {
  size: keyof typeof MARK_SIZES;
  className?: string;
  /** Load it first (the landing hero, where it's part of the first screen). */
  preload?: boolean;
}) {
  return (
    <span aria-hidden className={cn("relative block shrink-0 overflow-hidden", MARK_SIZES[size], className)}>
      {/* SVG: served as is (no resizing), so no sizes/srcset. */}
      <Image src={logo} alt="" fill preload={preload} unoptimized className="object-cover" />
    </span>
  );
}

/** "CindyTracker" wordmark, for dark (`night`) backgrounds. Size it with a text-* class. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-bold tracking-[-0.02em] text-surface", className)}>
      Cindy<span className="font-light text-accent-on-night">Tracker</span>
    </span>
  );
}
