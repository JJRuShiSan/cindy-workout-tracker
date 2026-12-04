import type { ApiErrorBody, ApiErrorCode, ApiResponse } from "@/types/api";

/** Thrown by the api wrapper when the answer is `{ ok: false }` or the request fails. */
export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    /** HTTP status; 0 when the request never got an answer. */
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** Worth retrying later (offline, server hiccup), as opposed to a request the server refused. */
  get retryable(): boolean {
    return this.status === 0 || this.status >= 500;
  }
}

function isEnvelope(value: unknown): value is ApiResponse<unknown> {
  if (typeof value !== "object" || value === null || !("ok" in value)) return false;
  const v = value as { ok: unknown; data?: unknown; error?: unknown };
  if (v.ok === true) return "data" in v;
  if (v.ok === false) {
    const e = v.error as Partial<ApiErrorBody> | undefined;
    return typeof e?.code === "string" && typeof e.message === "string";
  }
  return false;
}

/**
 * The single source of HTTP from the browser. Parses the ApiResponse<T>
 * envelope and throws ApiError on { ok: false } or a failed request.
 */
async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? { Accept: "application/json" } : { Accept: "application/json", "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("network_error", "Can't reach the server. Check your connection.", 0);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = undefined;
  }

  if (!isEnvelope(payload)) {
    throw new ApiError("bad_response", "The server sent an unexpected answer.", response.status);
  }
  if (!payload.ok) {
    const { code, message, details } = payload.error;
    throw new ApiError(code, message, response.status, details);
  }
  return payload.data as T;
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>("GET", path, undefined, signal),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
};

export type { ApiResponse };
