import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { pillButtonClass } from "@/components/pill-button";

/**
 * The landing "GET STARTED" button, from the Figma frame: 293 × 45 (hug),
 * accent fill, 24 px corners, padding 18 (sides), gap 8, label centred with the
 * arrow at the right.
 */
export function CtaButton({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className={pillButtonClass("primary", "justify-start")}
    >
      <span className="flex-1 pl-8 text-center">{children}</span>
      <ArrowRight size={24} />
    </Link>
  );
}
