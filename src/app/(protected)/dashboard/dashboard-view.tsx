"use client";

import Link from "next/link";
import { PageHeader } from "@/components/app-shell";
import { ErrorBlock, LoadingBlock } from "@/components/query-state";
import { ScalingBadge, ScoreBadge } from "@/components/score-badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardLabel } from "@/components/ui/card";
import { useSessionUser } from "@/hooks/use-session-user";
import { useWorkoutStats } from "@/hooks/use-workouts";
import { formatDate } from "@/lib/utils";
import type { PersonalRecordDto } from "@/types/api";

export function DashboardView() {
  const me = useSessionUser();
  const stats = useWorkoutStats();
  const name = me.data?.displayName;

  return (
    <>
      <PageHeader title={name ? `Hey, ${name}` : "Dashboard"} subtitle="Ready for Cindy?" />

      {stats.isPending ? (
        <LoadingBlock />
      ) : stats.isError ? (
        <ErrorBlock error={stats.error} />
      ) : (
        <div className="space-y-4">
          {stats.data.inProgress ? (
            <Card className="border-2 border-brand">
              <CardLabel>In progress</CardLabel>
              <p className="mt-1 text-lg">
                Started {formatDate(stats.data.inProgress.startedAt)} ·{" "}
                <ScoreBadge totalReps={stats.data.inProgress.totalReps} size="sm" />
              </p>
              <Link
                href={`/workouts/${stats.data.inProgress.id}/live`}
                className={buttonClasses({ size: "lg", className: "mt-4 w-full" })}
              >
                Resume
              </Link>
            </Card>
          ) : (
            <Link href="/start" className={buttonClasses({ size: "xl", className: "w-full" })}>
              Start Cindy
            </Link>
          )}

          <div className="grid grid-cols-2 gap-3">
            <PrCard label="Rx PR" pr={stats.data.prs.rx} />
            <PrCard label="Scaled PR" pr={stats.data.prs.scaled} />
          </div>

          <Card>
            <CardLabel>Last attempt</CardLabel>
            {stats.data.lastCompleted ? (
              <Link
                href={`/workouts/${stats.data.lastCompleted.id}/summary`}
                className="mt-2 flex items-center justify-between"
              >
                <ScoreBadge totalReps={stats.data.lastCompleted.totalReps} />
                <span className="flex flex-col items-end gap-1 text-sm text-neutral-400">
                  <ScalingBadge scaling={stats.data.lastCompleted.scaling} />
                  {formatDate(stats.data.lastCompleted.startedAt)}
                </span>
              </Link>
            ) : (
              <p className="mt-2 text-neutral-400">No attempts yet. Your first score sets the bar.</p>
            )}
          </Card>

          {stats.data.completedCount > 0 ? (
            <p className="text-center text-sm text-neutral-500">
              {stats.data.completedCount} completed{" "}
              {stats.data.completedCount === 1 ? "attempt" : "attempts"} ·{" "}
              <Link href="/history" className="font-semibold text-neutral-300">
                See history
              </Link>
            </p>
          ) : null}
        </div>
      )}
    </>
  );
}

function PrCard({ label, pr }: { label: string; pr: PersonalRecordDto | null }) {
  return (
    <Card>
      <CardLabel>{label}</CardLabel>
      {pr ? (
        <Link href={`/workouts/${pr.workoutId}/summary`} className="mt-2 block">
          <ScoreBadge totalReps={pr.totalReps} />
          <p className="mt-1 text-xs text-neutral-500">{formatDate(pr.startedAt)}</p>
        </Link>
      ) : (
        <p className="mt-2 text-2xl font-black text-neutral-600">—</p>
      )}
    </Card>
  );
}
