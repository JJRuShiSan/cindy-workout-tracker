import { cn } from "@/lib/utils";

const MARK_SIZES = {
  sm: "size-10 rounded-xl text-[8px]",
  md: "size-14 rounded-2xl text-[10px]",
  lg: "size-24 rounded-[28px] text-[13px]",
} as const;

/**
 * Logo placeholder: a neutral tile marked "LOGO". When the real logo arrives,
 * replace the tile with `<Image src="/logo.svg" … />` here; every screen uses
 * this component. Decorative: the wordmark next to it carries the name.
 */
export function LogoMark({ size, className }: { size: keyof typeof MARK_SIZES; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center bg-white/10 font-bold tracking-[0.18em] text-night-muted ring-1 ring-inset ring-white/15",
        MARK_SIZES[size],
        className,
      )}
    >
      LOGO
    </div>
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
