"use client";

import { useState, type FormEvent } from "react";
import { ErrorBlock, LoadingBlock } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import { Card, CardLabel } from "@/components/ui/card";
import { TextField } from "@/components/ui/field";
import { useSessionUser, useUpdateMe } from "@/hooks/use-session-user";
import { useLiveWorkoutStore } from "@/stores/live-workout.store";
import { logout } from "../../(auth)/actions";

export function AccountView() {
  const me = useSessionUser();

  if (me.isPending) return <LoadingBlock />;
  if (me.isError) return <ErrorBlock error={me.error} />;

  return (
    <div className="space-y-4">
      <Card>
        <CardLabel>Email</CardLabel>
        <p className="mt-1 break-all text-lg">{me.data.email ?? "—"}</p>
      </Card>

      <ProfileForm key={me.data.displayName ?? ""} initialName={me.data.displayName ?? ""} />
      <Preferences />

      <form action={logout}>
        <Button type="submit" variant="secondary" size="lg" className="w-full">
          Sign out
        </Button>
      </form>
    </div>
  );
}

function ProfileForm({ initialName }: { initialName: string }) {
  const update = useUpdateMe();
  const [name, setName] = useState(initialName);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    update.mutate({ displayName: name.trim() || null });
  };

  return (
    <Card>
      <form onSubmit={onSubmit} className="space-y-4">
        <TextField
          label="Display name"
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          error={update.isError ? update.error.message : undefined}
          hint={update.isSuccess ? "Saved." : undefined}
        />
        <Button
          type="submit"
          className="w-full"
          disabled={update.isPending || name.trim() === initialName}
        >
          {update.isPending ? "Saving…" : "Save"}
        </Button>
      </form>
    </Card>
  );
}

function Preferences() {
  const { soundEnabled, hapticsEnabled, wakeLockEnabled, setSoundEnabled, setHapticsEnabled, setWakeLockEnabled } =
    useLiveWorkoutStore();

  return (
    <Card className="space-y-1">
      <CardLabel className="mb-2">During a workout</CardLabel>
      <Toggle label="Sound cues" checked={soundEnabled} onChange={setSoundEnabled} />
      <Toggle label="Vibration" checked={hapticsEnabled} onChange={setHapticsEnabled} />
      <Toggle label="Keep screen awake" checked={wakeLockEnabled} onChange={setWakeLockEnabled} />
    </Card>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between rounded-xl py-3 text-left text-lg active:bg-neutral-800"
    >
      {label}
      <span
        className={`relative h-7 w-12 rounded-full transition-colors ${checked ? "bg-brand" : "bg-neutral-700"}`}
        aria-hidden
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-neutral-950 transition-transform ${checked ? "translate-x-6" : "translate-x-1"}`}
        />
      </span>
    </button>
  );
}
