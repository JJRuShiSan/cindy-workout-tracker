import type { ApiErrorCode, ApiResponse } from "@/types/api";

/** Thrown by the api wrapper for any non-ok envelope or network failure. */
export class ApiClientError extends Error {
  readonly code: ApiErrorCode | "network_error";
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ApiErrorCode | "network_error", message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiClientError("network_error", "Network error. Check your connection.", 0);
  }

  let json: ApiResponse<T>;
  try {
    json = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError("internal_error", `Unexpected response (${res.status})`, res.status);
  }

  if (!json.ok) {
    throw new ApiClientError(json.error.code, json.error.message, res.status, json.error.details);
  }
  return json.data;
}

/** The single source of HTTP from the browser. */
export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body ?? {}),
};
