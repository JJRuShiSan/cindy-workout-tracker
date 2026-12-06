import type { Metadata } from "next";
import { AccountScreen } from "@/components/account/account-screen";
import { SiteFooter } from "@/components/site-footer";
import { APP_VERSION } from "@/lib/app-version";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <>
      <AccountScreen />
      <SiteFooter version={APP_VERSION} />
    </>
  );
}
