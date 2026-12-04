import "server-only";
import { headers } from "next/headers";

/**
 * The public origin of the app (e.g. http://localhost:3000), for links in
 * emails. In production it must come from NEXT_PUBLIC_SITE_URL: request
 * headers can be spoofed, and this ends up in confirmation links. In
 * development it falls back to the request's host.
 */
export async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXT_PUBLIC_SITE_URL must be set in production (e.g. https://cindy.example.com).");
  }

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
