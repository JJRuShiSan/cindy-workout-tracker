import type { ReactNode } from "react";

/**
 * Locks the app to a phone-width column (design frame 402 px wide). On a
 * phone it fills the viewport exactly (100dvh); on wider screens the column
 * is centred on black (`backdrop`, chosen over the design system's `primary`
 * for now). On desktop its
 * scrollbars are hidden (`.phone-frame` in globals.css).
 */
export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="h-dvh w-full bg-backdrop">
      <div className="phone-frame relative mx-auto h-full w-full max-w-[402px] overflow-hidden bg-primary">{children}</div>
    </div>
  );
}
