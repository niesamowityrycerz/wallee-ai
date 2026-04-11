import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { TransactionsListFilters, TransactionsListResponse } from "@/lib/api/types";
import { useQuery } from "@tanstack/react-query";

function fetchTransactions(
  userId: number,
  filters: TransactionsListFilters
): Promise<TransactionsListResponse> {
  return apiClient.get<TransactionsListResponse>(`/api/v1/users/${userId}/transactions`, {
    currency: filters.currency,
    start_date: filters.start_date,
    end_date: filters.end_date,
  });
}

export function useTransactions(userId: number | undefined, filters: TransactionsListFilters) {
  return useQuery({
    queryKey: queryKeys.transactions.list(userId ?? 0, filters),
    queryFn: () => fetchTransactions(userId!, filters),
    enabled: typeof userId === "number",
    staleTime: Number.POSITIVE_INFINITY,
  });
}
