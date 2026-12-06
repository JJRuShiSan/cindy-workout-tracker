import { Fragment, type ReactNode } from "react";
import { PillHeading } from "@/components/pill-heading";
import { formatScore } from "@/lib/cindy";
import { WHAT_IS_CINDY } from "./content";

function Row({ label, detail, children, aside }: { label: string; detail: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    // One wrapper with dt/dd directly inside (valid <dl> markup); the grid puts the aside on the right.
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-4">
      <dt className="col-start-1 text-[13px] font-medium uppercase tracking-[0.08em] text-muted">{label}</dt>
      <dd className="col-start-1 mt-1 text-[17px] font-bold leading-snug text-ink-strong">{children}</dd>
      <dd className="col-start-1 mt-0.5 text-[15px] font-light text-muted">{detail}</dd>
      {aside && (
        <dd aria-hidden className="col-start-2 row-span-3 row-start-1">
          {aside}
        </dd>
      )}
    </div>
  );
}

export function WhatIsCindy() {
  const { format, round, score } = WHAT_IS_CINDY;
  return (
    <section id="what-is-cindy" aria-labelledby="what-is-cindy-title" className="flex min-h-[100cqh] scroll-mt-0 flex-col justify-center bg-paper py-12">
      <PillHeading as="h2" id="what-is-cindy-title" tabIndex={-1}>
        What is Cindy?
      </PillHeading>
      <div className="px-6 pt-8">
        <dl className="divide-y divide-line rounded-[20px] bg-surface ring-1 ring-line">
          <Row label={format.label} detail={format.detail}>
            {format.value}
          </Row>
          <Row label={round.label} detail={round.detail}>
            {round.steps.map((step, i) => (
              <Fragment key={step}>
                {i > 0 && (
                  <>
                    <span aria-hidden className="font-light text-accent-text">
                      {" → "}
                    </span>
                    <span className="sr-only">, then </span>
                  </>
                )}
                <span className="whitespace-nowrap">{step}</span>
              </Fragment>
            ))}
          </Row>
          <Row
            label={score.label}
            detail={
              <>
                <span className="sr-only">For example, </span>
                {score.detail}
              </>
            }
            aside={
              <span
                className="text-[34px] font-bold leading-none tracking-[-0.02em] tabular-nums text-ink-strong"
              >
                {formatScore(score.exampleTotalReps)}
              </span>
            }
          >
            {score.value}
          </Row>
        </dl>
      </div>
    </section>
  );
}
