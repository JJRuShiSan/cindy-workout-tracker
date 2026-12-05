import { ArrowDown } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/brand/logo";
import { buttonClass, TextLink } from "@/components/button";
import { ScrollLink } from "@/components/scroll-link";
import { HERO } from "./content";

/**
 * Fills the page's scroll container (100cqh, so it also works inside the
 * desktop PhoneFrame) minus 72 px, so the top of "What is Cindy?" peeks in below.
 */
export function Hero() {
  return (
    <section className="flex min-h-[calc(100cqh-72px)] flex-col items-center bg-night px-6 pb-3 pt-[max(40px,env(safe-area-inset-top))] text-center short:pt-[max(24px,env(safe-area-inset-top))]">
      <div className="flex w-full flex-1 flex-col items-center justify-center py-6">
        <LogoMark size="lg" className="short:size-[72px] short:rounded-[22px]" />
        <Wordmark className="mt-4 text-[24px]" />
        <h1 className="mt-8 max-w-[14ch] text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-surface short:mt-6 short:text-[28px]">
          {HERO.headline}
        </h1>
        <p className="mt-4 max-w-[32ch] text-balance text-[17px] font-light leading-relaxed text-night-muted">{HERO.subline}</p>
      </div>

      <div className="w-full max-w-sm pt-6">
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
        className="mt-2 grid size-11 place-items-center rounded-full text-surface active:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <ArrowDown size={24} strokeWidth={2.25} aria-hidden />
      </ScrollLink>
    </section>
  );
}
