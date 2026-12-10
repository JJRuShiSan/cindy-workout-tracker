import { Lock, MoveHorizontal, Smartphone, type IconComponent } from "@/components/icons";
import { PillHeading } from "@/components/pill-heading";
import { NEEDS, PRIVACY } from "./content";

/** A pull-up bar: Material Symbols has none. Temporary until the landing redesign. */
function BarIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 6h20M5 6v14M19 6v14M3 20h4M17 20h4" />
    </svg>
  );
}

const ICONS: Record<(typeof NEEDS)[number]["icon"], IconComponent | typeof BarIcon> = {
  phone: Smartphone,
  distance: MoveHorizontal,
  bar: BarIcon,
};

export function WhatYouNeed() {
  return (
    <section aria-labelledby="what-you-need-title" className="flex min-h-[100cqh] flex-col justify-center bg-primary py-12 short:py-7">
      <PillHeading as="h2" id="what-you-need-title">
        What you need
      </PillHeading>
      <div className="px-6 pt-8">
        <ul className="grid gap-[22px] short:gap-4">
          {NEEDS.map((need) => {
            const Icon = ICONS[need.icon];
            return (
              <li key={need.title} className="flex items-start gap-4">
                <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-md bg-surface/10 text-accent">
                  <Icon size={26} />
                </span>
                <div className="min-w-0 pt-1">
                  <p className="text-[17px] text-text">{need.title}</p>
                  <p className="mt-0.5 text-[15px] leading-snug text-secondary">{need.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-8 flex items-start gap-3.5 rounded-[20px] bg-surface/6 py-[18px] pl-4 pr-[18px] ring-1 ring-inset ring-secondary/15 short:mt-[22px]">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-accent text-primary">
            <Lock size={22} strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <p className="text-[17px] text-text">{PRIVACY.title}</p>
            <p className="mt-1 text-[15px] leading-[1.45] text-secondary">{PRIVACY.text}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
