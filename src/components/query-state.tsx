import { ApiClientError } from "@/lib/api/client";

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-40 items-center justify-center text-neutral-500" role="status">
      {label}
    </div>
  );
}

export function ErrorBlock({ error }: { error: unknown }) {
  const message =
    error instanceof ApiClientError ? error.message : "Something went wrong. Try again.";
  return (
    <div className="rounded-2xl bg-red-950/60 p-4 text-red-200" role="alert">
      {message}
    </div>
  );
}
