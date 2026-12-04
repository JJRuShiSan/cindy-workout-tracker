import { LogOut } from "lucide-react";
import { logout } from "@/app/(auth)/actions";

/** Plain form posting to the logout server action; works before JS loads. */
export function SignOutButton() {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="flex h-14 w-full items-center justify-center gap-2 rounded-[20px] bg-surface text-[17px] font-bold text-ink-strong ring-1 ring-line active:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <LogOut size={18} aria-hidden />
        Sign out
      </button>
    </form>
  );
}
