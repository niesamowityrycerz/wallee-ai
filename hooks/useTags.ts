import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { TagsListResponse } from "@/lib/api/types";

export function fetchTags(userId: number): Promise<TagsListResponse> {
  return apiClient.get<TagsListResponse>(`/api/v1/users/${userId}/tags`, {
    include_tagged_transactions_count: true,
  });
}

export function useTags(userId: number | undefined) {
  return useQuery<TagsListResponse>({
    queryKey: queryKeys.tags.list(userId ?? 0),
    queryFn: () => fetchTags(userId!),
    enabled: typeof userId === "number",
    staleTime: 60_000,
    retry: false,
  });
}
