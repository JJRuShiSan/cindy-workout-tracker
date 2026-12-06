import { LogoMark, Wordmark } from "@/components/brand/logo";
import { FOOTER } from "@/components/landing/content";

/**
 * The dark footer: logo, a copper line and copyright. Used on the landing page
 * and at the end of Dashboard, History, Summary and Account (which also shows
 * the app version). `mt-auto` keeps it at the bottom of short pages inside
 * AppShell's column.
 */
export function SiteFooter({ version }: { version?: string }) {
  return (
    <footer className="mt-auto bg-night px-6 pb-[max(40px,env(safe-area-inset-bottom))] pt-10">
      <div className="flex items-center gap-3">
        <LogoMark size="sm" />
        <Wordmark className="text-[17px]" />
      </div>
      <div aria-hidden className="mt-6 h-0.5 bg-accent" />
      <p className="mt-6 text-[14px] text-night-muted">{FOOTER.copyright}</p>
      {version ? <p className="mt-1 text-[13px] font-light tabular-nums text-night-muted">Version {version}</p> : null}
    </footer>
  );
}
