import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { TransactionsSummary } from "@/lib/api/types";

function fetchTransactionsSummary(userId: number): Promise<TransactionsSummary> {
  return apiClient.get<TransactionsSummary>(`/api/v1/users/${userId}/transactions/summary`);
}

export function useTransactionsSummary(userId: number | undefined) {
  return useQuery({
    queryKey: queryKeys.transactions.summary(userId ?? 0),
    queryFn: () => fetchTransactionsSummary(userId!),
    enabled: typeof userId === "number",
    staleTime: Number.POSITIVE_INFINITY,
  });
}
