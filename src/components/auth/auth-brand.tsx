import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark, Wordmark } from "@/components/brand/logo";

/**
 * Top of the sign-in screens (docs/design/login.png): the 170 px logo (a link
 * home), "CindyScore" and a line of text under it, all centred.
 */
export function AuthBrand({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="flex flex-col items-center text-center">
      <Link
        href="/"
        aria-label="CindyScore home"
        className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <LogoMark size="xl" preload className="short:size-24" />
      </Link>
      <Wordmark className="mt-[15px] text-h1 leading-6" />
      <h1 className="sr-only">{title}</h1>
      <p className="mt-5 max-w-[301px] text-body text-text">{children}</p>
    </header>
  );
}

/**
 * The card under AuthBrand (Figma: 354 wide, `surface`, contents 22 px in).
 * Lives here, not in the client form-fields module, so server pages can use it.
 */
export const authCardClass = "mt-[59px] rounded-md bg-surface px-[22px] pb-[17px] pt-[10px] short:mt-8";

export const AUTH_TAGLINE = "Start tracking your Cindy journey and your progress now for a stronger you with CindyScore!";
