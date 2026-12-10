import { cn } from "@/lib/utils";

/**
 * The Figma input (Profile, sign in, sign up): 40 px tall, `secondary` fill,
 * `primary` text, `radius-md`. 16 px text, so iOS doesn't zoom on focus.
 * `invalid` adds the 2 px `accent` outline (design system §5.5).
 */
export function textFieldClass(invalid?: boolean, className?: string): string {
  return cn(
    "h-10 w-full rounded-md bg-secondary px-[14px] text-body text-primary outline-hidden placeholder:text-surface",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    invalid && "outline-2 outline-offset-2 outline-accent",
    className,
  );
}
