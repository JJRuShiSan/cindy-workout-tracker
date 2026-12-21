"use client";

import { useEffect, useRef, useState } from "react";
import { FormMessage } from "./form-fields";

/**
 * Cloudflare Turnstile check for the sign-up and sign-in forms. Renders nothing when
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set (local dev, tests).
 *
 * Turnstile adds a hidden `cf-turnstile-response` field to the surrounding
 * form, which the sign-up and sign-in actions send to Supabase as `captchaToken`. A token
 * works once, so `resetKey` must change after every submit to get a new one.
 */

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile missing")));
    script.onerror = () => {
      scriptPromise = null; // allow a retry on the next mount
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export function Turnstile({ resetKey }: { resetKey?: unknown }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!SITE_KEY || !containerRef.current) return;
    const el = containerRef.current;
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled) return;
        widgetId.current = api.render(el, {
          sitekey: SITE_KEY,
          theme: "dark",
          size: "flexible",
          // An unused token goes stale after a few minutes: get a fresh one.
          "expired-callback": () => widgetId.current && api.reset(widgetId.current),
          callback: () => setFailed(false),
          "error-callback": () => {
            setFailed(true);
            return false; // let Turnstile show its own retry
          },
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, []);

  useEffect(() => {
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
  }, [resetKey]);

  if (!SITE_KEY) return null;
  return (
    <>
      {/* Reserves the flexible widget's 65 px so the form doesn't jump when it loads (64 px, off the spacing scale: deviation). */}
      <div ref={containerRef} className="mt-[10px] min-h-16" />
      <FormMessage>{failed && "Couldn’t load the check. Reload the page and try again."}</FormMessage>
    </>
  );
}
