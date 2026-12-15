"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => undefined;
/** True for a query string with `debug=1`. */
export const isDebugSearch = (search: string) => new URLSearchParams(search).get("debug") === "1";
const isDebugAddress = () => isDebugSearch(window.location.search);

/**
 * True when the address has `?debug=1` (the landmark recorder and live readout).
 * Always false on the server and during hydration, so the page markup matches.
 */
export function useDebugMode(): boolean {
  return useSyncExternalStore(subscribe, isDebugAddress, () => false);
}
