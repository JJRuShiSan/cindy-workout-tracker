import { LogoMark, Wordmark } from "@/components/brand/logo";
import { FOOTER } from "./content";

export function LandingFooter() {
  return (
    <footer className="bg-night px-6 pb-[max(40px,env(safe-area-inset-bottom))] pt-10">
      <div className="flex items-center gap-3">
        <LogoMark size="sm" />
        <Wordmark className="text-[17px]" />
      </div>
      <div aria-hidden className="mt-6 h-0.5 bg-accent" />
      <p className="mt-6 text-[14px] text-night-muted">{FOOTER.copyright}</p>
      <p className="mt-1 text-[13px] font-light text-night-muted">{FOOTER.disclaimer}</p>
    </footer>
  );
}
