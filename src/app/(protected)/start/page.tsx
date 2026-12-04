import type { Metadata } from "next";
import { PageHeader } from "@/components/app-shell";
import { StartForm } from "./start-form";

export const metadata: Metadata = { title: "Start" };

export default function StartPage() {
  return (
    <>
      <PageHeader title="Start Cindy" subtitle="Pick Rx or Scaled, then start the clock." />
      <StartForm />
    </>
  );
}
