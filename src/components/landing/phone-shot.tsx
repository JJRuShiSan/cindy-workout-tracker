import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A screenshot in a simple phone shape. The parent sets the height; the
 * screen inside the 5 px bezel keeps a 424:860 phone ratio (the screenshots'),
 * so callouts placed in % line up. Other portrait screenshots fill it from the
 * top, cropped at the bottom if taller (or slightly at the sides if wider).
 */
export function PhoneShot({
  src,
  alt,
  preload,
  className,
  children,
}: {
  src: string;
  alt: string;
  preload?: boolean;
  className?: string;
  /** Drawn over the screenshot (e.g. a callout), clipped to the screen. */
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "w-fit rounded-[30px] bg-[#120E12] p-[5px] shadow-[0_0_0_1px_rgba(255,255,255,0.1),0_18px_40px_rgba(0,0,0,0.35)]",
        className,
      )}
    >
      <div className="relative aspect-[424/860] h-full overflow-hidden rounded-[25px] bg-paper">
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          preload={preload}
          draggable={false}
          className="select-none object-cover object-top"
        />
        {children}
      </div>
    </div>
  );
}
