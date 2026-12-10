import { LogoMark, Wordmark } from "@/components/brand/logo";
import { CtaButton } from "./cta-button";
import { GET_STARTED } from "./content";

/** Last section (docs/design/landing-3-get-started.png). */
export function GetStarted() {
  return (
    <section aria-label="Get started" className="flex flex-col items-center bg-primary px-3 pb-[97px] pt-[103px] text-center">
      <LogoMark size="xl" />
      <Wordmark className="mt-3 text-h1" />
      <p className="mt-[30px] text-body text-text">{GET_STARTED.text}</p>
      <div className="mt-[26px] w-full">
        <CtaButton href="/signup">{GET_STARTED.cta}</CtaButton>
      </div>
    </section>
  );
}
