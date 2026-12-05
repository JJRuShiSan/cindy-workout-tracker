import Link from "next/link";
import { Eyebrow, TileFooter, tileClass } from "./tile";

/** Full-width tile to the History page, with how many Cindys are done. */
export function HistoryTile({ completedCount }: { completedCount: number }) {
  return (
    <Link href="/history" className={tileClass("col-span-2")}>
      <Eyebrow>History</Eyebrow>
      <span className="mt-1.5 text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink-strong">
        {completedCount} {completedCount === 1 ? "Cindy" : "Cindys"} completed
      </span>
      <span className="mt-1.5 text-[15px] leading-snug text-muted">
        Every workout, your notes and your progress over time.
      </span>
      <TileFooter>See full history</TileFooter>
    </Link>
  );
}
