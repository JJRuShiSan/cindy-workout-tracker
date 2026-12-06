import type { ReactNode } from "react";

/**
 * Locks the app to a phone-sized screen. On a phone it fills the viewport
 * exactly (100dvh). On wider screens it shows as a centered phone frame,
 * square-cornered, with its scrollbars hidden (`.phone-frame` in globals.css).
 */
export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="h-dvh w-full frame:grid frame:place-items-center frame:bg-backdrop">
      <div className="phone-frame relative h-full w-full overflow-hidden bg-paper frame:h-[min(932px,calc(100dvh-48px))] frame:w-[430px] frame:shadow-[0_24px_60px_rgba(26,21,27,0.18)] frame:ring-1 frame:ring-line">
        {children}
      </div>
    </div>
  );
}
