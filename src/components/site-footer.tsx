import { LogoMark, Wordmark } from "@/components/brand/logo";
import { FOOTER } from "@/components/landing/content";

/**
 * The dark footer: logo, a copper line, copyright and disclaimer. Used on the
 * landing page and at the end of Account, where it also shows the app version.
 */
export function SiteFooter({ version }: { version?: string }) {
  return (
    <footer className="bg-night px-6 pb-[max(40px,env(safe-area-inset-bottom))] pt-10">
      <div className="flex items-center gap-3">
        <LogoMark size="sm" />
        <Wordmark className="text-[17px]" />
      </div>
      <div aria-hidden className="mt-6 h-0.5 bg-accent" />
      <p className="mt-6 text-[14px] text-night-muted">{FOOTER.copyright}</p>
      <p className="mt-1 text-[13px] font-light text-night-muted">{FOOTER.disclaimer}</p>
      {version ? <p className="mt-1 text-[13px] font-light tabular-nums text-night-muted">Version {version}</p> : null}
    </footer>
  );
}
