import type { Viewport } from "next";
import { GetStarted } from "@/components/landing/get-started";
import { Hero } from "@/components/landing/hero";
import { JustDo } from "@/components/landing/just-do";
import { PRIMARY } from "@/lib/theme";

/** Browser bar matches the dark hero. */
export const viewport: Viewport = { themeColor: PRIMARY };

/**
 * Landing page for guests (signed-in visitors are sent to the dashboard by
 * the proxy). One long page; this div is its scroll container inside
 * PhoneFrame, and a size container so every section can be one screen tall
 * (100cqh) and the big landing text can scale with its width (cqw).
 */
export default function LandingPage() {
  return (
    <div className="h-full overflow-x-clip overflow-y-auto bg-primary @container-size">
      <main>
        <Hero />
        <JustDo />
        <GetStarted />
      </main>
    </div>
  );
}
