import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWorkout } from "@/hooks/use-workout";
import type { RepEventDto, WorkoutDetailDto } from "@/types/api";
import { mutationKeys, queryKeys } from "./keys";
import { addOptimisticRep, removeRep, type NewRep, type WorkoutDetail } from "./workout-cache";

const T0 = Date.parse("2026-12-05T10:00:00.000Z");
const iso = (ms: number) => new Date(ms).toISOString();
const W = "w1";

const rep = (n: number): RepEventDto => ({
  id: `s${n}`,
  clientEventId: `c${n}`,
  movement: "pull_up",
  source: "manual",
  confidence: null,
  performedAt: iso(T0 + n * 1000),
  createdAt: iso(T0 + n * 1000),
  voidedAt: null,
  voidedReason: null,
});

const dto = (reps: RepEventDto[]): WorkoutDetailDto => ({
  id: W,
  status: "in_progress",
  scaling: "rx",
  notes: null,
  timeCapSeconds: 1200,
  startedAt: iso(T0),
  endedAt: null,
  totalReps: reps.length,
  score: { rounds: 0, extraReps: reps.length },
  createdAt: iso(T0),
  reps,
  serverTime: iso(T0),
});

const newRep = (n: number): NewRep => ({
  clientEventId: `c${n}`,
  movement: "pull_up",
  source: "manual",
  confidence: null,
  performedAt: iso(T0 + n * 1000),
});

/** The server answers GET /api/workouts/w1 with these reps. */
function serverHas(reps: RepEventDto[]) {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ok: true, data: dto(reps) })));
}

/** A mutation that stays pending (sent, waiting for the server). */
async function pending(client: QueryClient, key: readonly unknown[], variables: unknown) {
  const m = client.getMutationCache().build(client, { mutationKey: key, mutationFn: () => new Promise(() => {}) });
  void m.execute(variables);
  await new Promise((r) => setTimeout(r, 0));
}

afterEach(() => vi.unstubAllGlobals());

describe("rep cache with a real QueryClient", () => {
  it("a refused rep rolled back stays gone, also after a refetch", async () => {
    const client = new QueryClient();
    const key = queryKeys.workouts.detail(W);
    serverHas([rep(1)]);
    client.setQueryData(key, await fetchWorkout(client, W));

    client.setQueryData<WorkoutDetail>(key, (d) => addOptimisticRep(d!, newRep(2)));
    expect(client.getQueryData<WorkoutDetail>(key)!.totalReps).toBe(2);
    client.setQueryData<WorkoutDetail>(key, (d) => removeRep(d!, "c2"));
    expect(client.getQueryData<WorkoutDetail>(key)!.totalReps).toBe(1);

    await client.fetchQuery({ queryKey: key, queryFn: () => fetchWorkout(client, W), staleTime: 0 });
    expect(client.getQueryData<WorkoutDetail>(key)!.reps.map((r) => r.clientEventId)).toEqual(["c1"]);
  });

  it("a refetch mid-workout keeps reps and undos that are still being sent", async () => {
    const client = new QueryClient();
    await pending(client, mutationKeys.logRep(W), newRep(3));
    await pending(client, mutationKeys.voidRep(W), { clientEventId: "c2", reason: "manual_undo" });
    serverHas([rep(1), rep(2)]);

    const d = await fetchWorkout(client, W);
    expect(d.reps.map((r) => r.clientEventId)).toEqual(["c1", "c2", "c3"]);
    expect(d.reps[1]!.voidedReason).toBe("manual_undo");
    expect(d.totalReps).toBe(2);
  });

  it("keeps a rep that was saved while the refetch was out, and drops one the server refused", async () => {
    const client = new QueryClient();
    const build = (key: readonly unknown[], fn: () => Promise<unknown>) =>
      client.getMutationCache().build(client, { mutationKey: key, mutationFn: fn, retry: false });
    let saveA!: () => void;
    let refuseB!: () => void;
    const a = build(mutationKeys.logRep(W), () => new Promise<void>((r) => (saveA = r)));
    const b = build(mutationKeys.logRep(W), () => new Promise<void>((_, reject) => (refuseB = () => reject(new Error("CT001")))));
    const doneA = a.execute(newRep(2));
    const doneB = b.execute(newRep(3)).catch(() => {});
    await new Promise((r) => setTimeout(r, 0));

    // The server's snapshot was taken before rep 2 was saved.
    let answer!: () => void;
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((r) => (answer = () => r(Response.json({ ok: true, data: dto([rep(1)]) }))))));
    const refetch = fetchWorkout(client, W);
    await new Promise((r) => setTimeout(r, 0));
    saveA();
    refuseB();
    await Promise.all([doneA, doneB]);
    answer();

    expect((await refetch).reps.map((r) => r.clientEventId)).toEqual(["c1", "c2"]);
  });

  it("ignores pending work for another workout", async () => {
    const client = new QueryClient();
    await pending(client, mutationKeys.logRep("other"), newRep(3));
    serverHas([rep(1)]);
    expect((await fetchWorkout(client, W)).totalReps).toBe(1);
  });
});
