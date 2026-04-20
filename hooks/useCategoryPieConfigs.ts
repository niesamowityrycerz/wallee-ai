import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { CategoryPieConfigsResponse } from "@/lib/api/types";
import { useQuery } from "@tanstack/react-query";

function fetchCategoryPieConfigs(userId: number): Promise<CategoryPieConfigsResponse> {
  return apiClient.get<CategoryPieConfigsResponse>(`/api/v1/users/${userId}/analytics/category_pie_configs`);
}

export function useCategoryPieConfigs(userId: number | undefined) {
  return useQuery({
    queryKey: queryKeys.transactions.categoryPieConfigs(userId ?? 0),
    queryFn: () => fetchCategoryPieConfigs(userId!),
    enabled: typeof userId === "number",
    staleTime: 60_000,
  });
}
