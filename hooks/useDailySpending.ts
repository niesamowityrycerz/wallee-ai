import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { DailySpendingResponse, TransactionsListFilters } from "@/lib/api/types";
import { useQuery } from "@tanstack/react-query";

function fetchDailySpending(
  userId: number,
  filters: TransactionsListFilters
): Promise<DailySpendingResponse> {
  return apiClient.get<DailySpendingResponse>(`/api/v1/users/${userId}/analytics/spending`, {
    currency: filters.currency,
    start_date: filters.start_date,
    end_date: filters.end_date,
  });
}

/** Ready-to-chart daily totals (ready transactions only); query uses DD-MM-YYYY like the transactions list. */
export function useDailySpending(userId: number | undefined, filters: TransactionsListFilters) {
  return useQuery({
    queryKey: queryKeys.transactions.dailySpending(userId ?? 0, filters),
    queryFn: () => fetchDailySpending(userId!, filters),
    enabled: typeof userId === "number",
    staleTime: Number.POSITIVE_INFINITY,
  });
}
