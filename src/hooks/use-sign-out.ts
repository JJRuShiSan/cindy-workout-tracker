"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { endSession } from "@/app/(auth)/actions";
import { SIGN_IN_PATH } from "@/lib/auth-routes";

/**
 * Sign out, then load the sign-in page fresh. The full page load drops
 * everything this tab held (the cached name, email and workouts, reps still
 * queued), so the next person on a shared phone never sees the last one's data.
 */
export function useSignOut() {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  const signOut = async () => {
    setPending(true);
    try {
      await endSession();
    } catch {
      // Offline or the server didn't answer: still leave; the session cookie
      // is checked on the next request anyway.
    }
    queryClient.getMutationCache().clear();
    queryClient.clear();
    window.location.assign(SIGN_IN_PATH);
  };

  return { signOut, pending };
}
