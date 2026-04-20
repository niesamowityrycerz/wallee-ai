import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { SpendingByCategoryResponse, TransactionsListFilters } from "@/lib/api/types";
import { useQuery } from "@tanstack/react-query";

function fetchSpendingByCategory(
  userId: number,
  filters: TransactionsListFilters,
  categoryPieConfigId: number
): Promise<SpendingByCategoryResponse> {
  return apiClient.get<SpendingByCategoryResponse>(`/api/v1/users/${userId}/analytics/spending_by_category`, {
    currency: filters.currency,
    start_date: filters.start_date,
    end_date: filters.end_date,
    category_pie_config_id: categoryPieConfigId,
  });
}

export function useSpendingByCategory(
  userId: number | undefined,
  filters: TransactionsListFilters,
  categoryPieConfigId: number | null
) {
  return useQuery({
    queryKey: queryKeys.transactions.spendingByCategory(userId ?? 0, filters, categoryPieConfigId ?? 0),
    queryFn: () => fetchSpendingByCategory(userId!, filters, categoryPieConfigId!),
    enabled: typeof userId === "number" && categoryPieConfigId != null,
    staleTime: Number.POSITIVE_INFINITY,
  });
}
