import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { TopCategoriesResponse } from "@/lib/api/types";
import { useQuery } from "@tanstack/react-query";

function fetchTopCategories(userId: number): Promise<TopCategoriesResponse> {
  return apiClient.get<TopCategoriesResponse>(`/api/v1/users/${userId}/analytics/top_categories`);
}

/** Top position categories by usage (90d); used when building a category pie config. */
export function useTopCategories(userId: number | undefined, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.transactions.topCategories(userId ?? 0),
    queryFn: () => fetchTopCategories(userId!),
    enabled: typeof userId === "number" && enabled,
    staleTime: Number.POSITIVE_INFINITY,
  });
}
