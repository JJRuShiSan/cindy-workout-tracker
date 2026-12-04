/** Temporary page body for screens that aren't built yet. Delete once all pages are real. */
export function Placeholder({ title, todo }: { title: string; todo: string }) {
  return (
    <div className="space-y-3 py-6">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="font-light text-neutral-400">TODO: {todo}</p>
    </div>
  );
}
