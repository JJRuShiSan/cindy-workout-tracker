import Link from "next/link";
import { ArrowRight } from "@/components/icons";

/**
 * The landing "GET STARTED" button, from the Figma frame: 293 × 45 (hug),
 * accent fill, 24 px corners, padding 18 (sides), gap 8, label centred with the
 * arrow at the right.
 */
export function CtaButton({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="mx-auto flex h-[45px] w-[293px] max-w-full items-center gap-2 rounded-[24px] bg-accent px-[18px] text-body text-primary transition-transform duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text"
    >
      <span className="flex-1 pl-8 text-center uppercase">{children}</span>
      <ArrowRight size={24} />
    </Link>
  );
}
