import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { TagTransactionsResponse } from "@/lib/api/types";
import { useQuery } from "@tanstack/react-query";

function fetchTagTransactions(userId: number, tagId: number): Promise<TagTransactionsResponse> {
  return apiClient.get<TagTransactionsResponse>(`/api/v1/users/${userId}/tags/${tagId}/transactions`);
}

export function useTagTransactions(userId: number | undefined, tagId: number | undefined) {
  return useQuery({
    queryKey:
      typeof userId === "number" && typeof tagId === "number"
        ? queryKeys.tags.tagTransactions(userId, tagId)
        : (["tags", "tagTransactions", "disabled"] as const),
    queryFn: () => fetchTagTransactions(userId!, tagId!),
    enabled: typeof userId === "number" && typeof tagId === "number" && Number.isFinite(tagId),
    staleTime: Number.POSITIVE_INFINITY,
  });
}
