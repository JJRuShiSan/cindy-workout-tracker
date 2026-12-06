"use client";

import type { ComponentProps, MouseEvent } from "react";

type ScrollLinkProps = Omit<ComponentProps<"a">, "href"> & { href: `#${string}` };

/**
 * In-page link. A real `<a href="#…">`, so it still jumps without JavaScript.
 * With JavaScript it scrolls only the element that actually scrolls (the
 * page's own container inside PhoneFrame), smoothly only when the
 * person hasn't asked for reduced motion, then moves focus to the target's
 * heading (the element with tabIndex={-1}) so keyboard and screen-reader
 * users continue from there. Use scroll-margin-top on the target.
 */
export function ScrollLink({ href, onClick, ...props }: ScrollLinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    event.preventDefault();

    const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    // Not scrollIntoView: near the end of the page it can't bring the target
    // to the top, so it also scrolls the overflow-hidden frame around the
    // page, which shifts the whole app up and leaves a blank strip below.
    // Scrolling the container itself stops at its end instead.
    const scroller = scrollParent(target);
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const top = scroller.scrollTop + target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - margin;
    scroller.scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
    // Keep the address in step, as the default jump would (without adding a history entry).
    history.replaceState(history.state, "", href);
    const focusTarget = target.querySelector<HTMLElement>("[tabindex='-1']") ?? target;
    focusTarget.focus({ preventScroll: true });
  }

  return <a href={href} onClick={handleClick} {...props} />;
}

/** The nearest ancestor that scrolls vertically, or the page itself. */
function scrollParent(element: HTMLElement): HTMLElement {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node;
  }
  return document.scrollingElement as HTMLElement;
}
