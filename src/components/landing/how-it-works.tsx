import { PillHeading } from "@/components/pill-heading";
import { PRIVACY, STEPS } from "./content";

/** 56 px tile. Holds an emoji for now; swap the emoji for an illustration here. */
function StepTile({ emoji }: { emoji: string }) {
  return (
    <div aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/10 text-[28px] leading-none">
      {emoji}
    </div>
  );
}

export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works-title" className="flex min-h-[100cqh] flex-col justify-center bg-night py-12">
      <PillHeading as="h2" id="how-it-works-title">
        How it works
      </PillHeading>
      <div className="px-6 pt-8">
        <ol className="space-y-6">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex items-start gap-4">
              <StepTile emoji={step.emoji} />
              <div className="min-w-0 pt-0.5">
                <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-accent-on-night">Step {i + 1}</p>
                <p className="mt-0.5 text-[17px] font-bold text-surface">{step.title}</p>
                <p className="mt-0.5 text-[15px] font-light leading-snug text-night-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-10 flex items-start gap-3 border-t border-white/15 pt-6 text-[15px] leading-snug text-surface">
          <span aria-hidden className="text-[20px] leading-none">
            {PRIVACY.emoji}
          </span>
          {PRIVACY.text}
        </p>
      </div>
    </section>
  );
}
