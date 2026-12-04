import type { Metadata } from "next";
import { PageHeader } from "@/components/app-shell";
import { HistoryList } from "./history-list";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage() {
  return (
    <>
      <PageHeader title="History" subtitle="Every attempt, newest first." />
      <HistoryList />
    </>
  );
}
