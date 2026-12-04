"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { UserDto } from "@/types/api";

/** The signed-in user's profile. Fetched once per session. */
export function useSessionUser() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api.get<UserDto>("/api/users/me"),
    staleTime: Infinity,
  });
}

export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { displayName: string | null }) => api.patch<UserDto>("/api/users/me", input),
    onSuccess: (user) => queryClient.setQueryData(queryKeys.me, user),
  });
}
