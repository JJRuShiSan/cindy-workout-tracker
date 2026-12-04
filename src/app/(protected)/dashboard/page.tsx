import { SignOutButton } from "@/components/auth/sign-out-button";
import { Placeholder } from "@/components/placeholder";
import { getSignedInUser } from "@/lib/supabase/session";

export default async function DashboardPage() {
  const user = await getSignedInUser();
  return (
    <main className="mx-auto max-w-lg space-y-6 px-6">
      <Placeholder title="Dashboard" todo="PRs, last attempt, Start Cindy button" />
      <p className="text-[15px] font-light text-muted">
        Signed in as <span className="font-medium text-ink">{user?.email}</span>
      </p>
      {/* Temporary until the account page and bottom nav exist (Phase 5). */}
      <SignOutButton />
    </main>
  );
}
