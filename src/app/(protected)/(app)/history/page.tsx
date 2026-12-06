import type { Metadata } from "next";
import { HistoryScreen } from "@/components/history/history-screen";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage() {
  return (
    <>
      <HistoryScreen />
      <SiteFooter />
    </>
  );
}
