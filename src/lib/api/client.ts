import type { ApiResponse } from "@/types/api";

/**
 * The single source of HTTP from the browser. Parses the ApiResponse<T>
 * envelope and throws on { ok: false }.
 */
async function request<T>(_method: string, _path: string, _body?: unknown): Promise<T> {
  // TODO: fetch, parse ApiResponse<T>, throw a typed error when !ok.
  throw new Error("Not implemented: api client");
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
};

export type { ApiResponse };
