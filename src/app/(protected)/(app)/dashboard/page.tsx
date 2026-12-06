import type { Metadata } from "next";
import { DashboardScreen } from "@/components/dashboard/dashboard-screen";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <DashboardScreen />
      <SiteFooter />
    </>
  );
}
