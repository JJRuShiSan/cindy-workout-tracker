import type { Viewport } from "next";
import { GetStarted } from "@/components/landing/get-started";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { SiteFooter } from "@/components/site-footer";
import { WhatCounts } from "@/components/landing/what-counts";
import { WhatIsCindy } from "@/components/landing/what-is-cindy";
import { WhatYouNeed } from "@/components/landing/what-you-need";
import { NIGHT } from "@/lib/theme";

/** Browser bar matches the dark hero. */
export const viewport: Viewport = { themeColor: NIGHT };

/**
 * Landing page for guests (signed-in visitors are sent to the dashboard by
 * the proxy). One long page; this div is its scroll container inside
 * PhoneFrame, and a size container so every section can be one screen tall
 * (100cqh) rather than sized to the browser window. CSS smooth scroll covers the
 * no-JavaScript case.
 */
export default function LandingPage() {
  return (
    <div className="h-full overflow-y-auto bg-night [container-type:size] motion-safe:scroll-smooth">
      <main>
        <Hero />
        <WhatIsCindy />
        <HowItWorks />
        <WhatCounts />
        <WhatYouNeed />
        <GetStarted />
      </main>
      <SiteFooter />
    </div>
  );
}
