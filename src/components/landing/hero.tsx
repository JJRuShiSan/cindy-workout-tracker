import { ArrowDown } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/brand/logo";
import { buttonClass, TextLink } from "@/components/button";
import { ScrollLink } from "@/components/scroll-link";
import { HERO, HERO_SHOT } from "./content";
import { PhoneShot } from "./phone-shot";

/**
 * Exactly one screen tall (100cqh, so it also works inside the desktop
 * PhoneFrame): the phone takes whatever height the text and buttons leave.
 * Short screens drop the phone and let the section grow if it must.
 */
export function Hero() {
  return (
    <section className="flex h-[100cqh] flex-col items-center bg-night px-6 pb-2 pt-[max(32px,env(safe-area-inset-top))] text-center short:h-auto short:min-h-[100cqh] short:pt-[max(24px,env(safe-area-inset-top))]">
      <div className="flex flex-col items-center short:flex-1 short:justify-center short:py-6">
        <div className="flex items-center gap-3">
          <LogoMark size="sm" preload className="size-12 rounded-2xl" />
          <Wordmark className="text-[22px]" />
        </div>
        <h1 className="mt-6 max-w-[14ch] text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-surface short:text-[28px]">
          {HERO.headline}
        </h1>
        <p className="mt-3 max-w-[34ch] text-balance text-[17px] font-light leading-relaxed text-night-muted">{HERO.subline}</p>
      </div>

      <div className="flex min-h-0 w-full flex-1 justify-center pb-5 pt-6 short:hidden">
        <PhoneShot src={HERO_SHOT.src} alt={HERO_SHOT.alt} preload className="h-full" />
      </div>

      <div className="w-full max-w-sm">
        <ScrollLink href="#get-started" className={buttonClass("primary", "night")}>
          Get started
        </ScrollLink>
        <p className="mt-2 text-[15px] font-light text-night-muted">
          Have an account?{" "}
          <TextLink href="/login" on="night">
            Sign in
          </TextLink>
        </p>
      </div>

      <ScrollLink
        href="#what-is-cindy"
        aria-label="Scroll to What is Cindy?"
        className="mt-1 grid size-11 shrink-0 place-items-center rounded-full text-surface active:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <ArrowDown size={24} strokeWidth={2.25} aria-hidden />
      </ScrollLink>
    </section>
  );
}
