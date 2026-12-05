import { isServer, QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/client";

const MAX_RETRIES = 3;

/** Retry only what might work next time (offline, server hiccup), never a refusal like 400, 401, 404 or 409. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && !error.retryable) return false;
  return failureCount < MAX_RETRIES;
}

/** 1 s, 2 s, 4 s … capped at 15 s. */
export const retryDelay = (attempt: number) => Math.min(1000 * 2 ** attempt, 15_000);

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: shouldRetry, retryDelay },
      mutations: { retry: shouldRetry, retryDelay },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/** One QueryClient per browser tab; a fresh one per server render. */
export function getQueryClient(): QueryClient {
  if (isServer) return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
