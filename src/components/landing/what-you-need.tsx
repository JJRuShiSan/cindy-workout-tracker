import { Lock, MoveHorizontal, Smartphone, type LucideIcon } from "lucide-react";
import { PillHeading } from "@/components/pill-heading";
import { NEEDS, PRIVACY } from "./content";

/** A pull-up bar: lucide has none. Same 24-unit grid and stroke as its icons. */
function BarIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 6h20M5 6v14M19 6v14M3 20h4M17 20h4" />
    </svg>
  );
}

const ICONS: Record<(typeof NEEDS)[number]["icon"], LucideIcon | typeof BarIcon> = {
  phone: Smartphone,
  distance: MoveHorizontal,
  bar: BarIcon,
};

export function WhatYouNeed() {
  return (
    <section aria-labelledby="what-you-need-title" className="flex min-h-[100cqh] flex-col justify-center bg-night py-12 short:py-7">
      <PillHeading as="h2" id="what-you-need-title">
        What you need
      </PillHeading>
      <div className="px-6 pt-8">
        <ul className="grid gap-[22px] short:gap-4">
          {NEEDS.map((need) => {
            const Icon = ICONS[need.icon];
            return (
              <li key={need.title} className="flex items-start gap-4">
                <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/10 text-accent-on-night">
                  <Icon size={26} />
                </span>
                <div className="min-w-0 pt-1">
                  <p className="text-[17px] font-bold text-surface">{need.title}</p>
                  <p className="mt-0.5 text-[15px] font-light leading-snug text-night-muted">{need.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-8 flex items-start gap-3.5 rounded-[20px] bg-white/[0.06] py-[18px] pl-4 pr-[18px] ring-1 ring-inset ring-white/15 short:mt-[22px]">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-accent text-ink-strong">
            <Lock size={22} strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <p className="text-[17px] font-bold text-surface">{PRIVACY.title}</p>
            <p className="mt-1 text-[15px] font-light leading-[1.45] text-night-muted">{PRIVACY.text}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
