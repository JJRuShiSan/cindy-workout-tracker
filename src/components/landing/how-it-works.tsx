import { PillHeading } from "@/components/pill-heading";
import { SLIDES } from "./content";
import { HowItWorksCarousel } from "./how-it-works-carousel";

/**
 * Exactly one screen tall (h, not min-h): the carousel's cards take whatever
 * height the heading, caption and controls leave. Very short screens (and
 * large text there) get a fixed card height and a section that can grow.
 */
export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-title"
      className="flex h-[100cqh] flex-col overflow-hidden bg-primary pb-[max(24px,env(safe-area-inset-bottom))] pt-8 short:pb-[max(16px,env(safe-area-inset-bottom))] short:pt-5 tiny:h-auto tiny:min-h-[100cqh] sideways:h-auto sideways:min-h-[100cqh]"
    >
      <PillHeading as="h2" id="how-it-works-title">
        How it works
      </PillHeading>
      <HowItWorksCarousel slides={SLIDES} labelledBy="how-it-works-title" />
    </section>
  );
}
