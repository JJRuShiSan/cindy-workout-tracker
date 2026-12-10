import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/brand/logo";
import { CtaButton } from "./cta-button";
import { GET_STARTED, HERO } from "./content";

/** First section (docs/design/landing-1-hero.png): at least one screen tall; on short phones the button is below the fold, as designed. */
export function Hero() {
  const [getUp, move, doCindy] = HERO.lines;
  return (
    <section className="flex min-h-[100cqh] flex-col bg-primary px-3 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(28px,env(safe-area-inset-top))]">
      <div className="flex items-center gap-2 px-4">
        <LogoMark size="md" preload className="size-12" />
        <Wordmark className="text-h1" />
      </div>

      <h1 className="mt-[82px] flex flex-col gap-[104px] whitespace-nowrap text-hero uppercase">
        <span className="text-text">{getUp}</span>{" "}
        <span className="text-center text-text">{move}</span>{" "}
        <span className="text-right text-accent">{doCindy}</span>
      </h1>

      <p className="mt-[43px] max-w-[300px] text-body text-text">{HERO.text}</p>

      <div className="mt-[47px]">
        <CtaButton href="/signup">{GET_STARTED.cta}</CtaButton>
      </div>
      <p className="mt-4 text-center text-body text-text">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-accent underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Sign in
        </Link>
      </p>
    </section>
  );
}
