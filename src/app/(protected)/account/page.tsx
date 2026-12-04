import type { Metadata } from "next";
import { PageHeader } from "@/components/app-shell";
import { AccountView } from "./account-view";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Account" />
      <AccountView />
    </>
  );
}
