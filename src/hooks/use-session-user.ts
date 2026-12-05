"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { UserDto } from "@/types/api";

/** Current user's profile (TanStack Query, staleTime: Infinity). */
export function useSessionUser() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: ({ signal }) => api.get<UserDto>("/api/users/me", signal),
    staleTime: Infinity,
  });
}

/** Change the display name; an empty one clears it. */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { displayName: string | null }) => api.patch<UserDto>("/api/users/me", input),
    onSuccess: (user) => queryClient.setQueryData(queryKeys.me, user),
  });
}
