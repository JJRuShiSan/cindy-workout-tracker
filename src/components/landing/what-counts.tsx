import { PillHeading } from "@/components/pill-heading";
import { REP_FIX, REP_RULES } from "./content";

function Check({ tag, children }: { tag: string; children: string }) {
  return (
    <li className="flex items-start gap-2.5 text-[15px] leading-snug text-text">
      <span className="w-[46px] shrink-0 rounded-full bg-surface py-0.5 text-center text-[12px] uppercase tracking-[0.04em] text-secondary">
        {tag}
      </span>
      {children}
    </li>
  );
}

export function WhatCounts() {
  return (
    <section aria-labelledby="what-counts-title" className="flex min-h-[100cqh] flex-col justify-center bg-primary py-12 short:py-7">
      <PillHeading as="h2" id="what-counts-title">
        What counts as a rep?
      </PillHeading>
      <div className="px-6 pt-7">
        <div className="divide-y divide-surface rounded-[20px] bg-surface ring-1 ring-surface">
          {REP_RULES.map((rule) => (
            <div key={rule.move} className="px-5 py-4 short:px-[18px] short:py-3">
              <h3 className="text-[17px] text-text">{rule.move}</h3>
              <ul className="mt-2 grid gap-1.5 short:mt-1.5 short:gap-1">
                <Check tag="Down">{rule.down}</Check>
                <Check tag="Up">{rule.up}</Check>
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-3.5 rounded-[20px] bg-surface py-3.5 pl-3.5 pr-4 short:mt-3 short:py-2.5">
          <div aria-hidden className="flex shrink-0 gap-1.5">
            {["\u22121", "+1"].map((k) => (
              <span key={k} className="grid h-11 w-[38px] place-items-center rounded-md bg-surface text-[17px] text-text ring-1 ring-inset ring-surface">
                {k}
              </span>
            ))}
          </div>
          <p className="text-[15px] leading-snug text-text">
            <b className="text-text">{REP_FIX.lead}</b> {REP_FIX.text}
          </p>
        </div>
        <p className="mt-3.5 text-[14px] leading-snug text-secondary">{REP_FIX.note}</p>
      </div>
    </section>
  );
}
