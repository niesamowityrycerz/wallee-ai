import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { TransactionsSummary, TransactionsSummaryFilters } from "@/lib/api/types";

function fetchTransactionsSummary(
  userId: number,
  filters: TransactionsSummaryFilters
): Promise<TransactionsSummary> {
  return apiClient.get<TransactionsSummary>(`/api/v1/users/${userId}/transactions/summary`, {
    currency: filters.currency,
    from_date: filters.from_date,
    to_date: filters.to_date,
  });
}

export function useTransactionsSummary(
  userId: number | undefined,
  filters: TransactionsSummaryFilters
) {
  return useQuery({
    queryKey: queryKeys.transactions.summary(userId ?? 0, filters),
    queryFn: () => fetchTransactionsSummary(userId!, filters),
    enabled: typeof userId === "number",
    staleTime: Number.POSITIVE_INFINITY,
  });
}
