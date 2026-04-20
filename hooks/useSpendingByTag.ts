import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { SpendingByTagResponse, TransactionsListFilters } from "@/lib/api/types";
import { useQuery } from "@tanstack/react-query";

function fetchSpendingByTag(
  userId: number,
  filters: TransactionsListFilters
): Promise<SpendingByTagResponse> {
  return apiClient.get<SpendingByTagResponse>(`/api/v1/users/${userId}/analytics/spending_by_tag`, {
    currency: filters.currency,
    start_date: filters.start_date,
    end_date: filters.end_date,
  });
}

/** Totals by tag (+ untagged) for the same filters as daily spending analytics. */
export function useSpendingByTag(userId: number | undefined, filters: TransactionsListFilters) {
  return useQuery({
    queryKey: queryKeys.transactions.spendingByTag(userId ?? 0, filters),
    queryFn: () => fetchSpendingByTag(userId!, filters),
    enabled: typeof userId === "number",
    staleTime: Number.POSITIVE_INFINITY,
  });
}
