import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { TransactionsListResponse } from "@/lib/api/types";
import { useQuery } from "@tanstack/react-query";

function fetchTransactions(userId: number): Promise<TransactionsListResponse> {
 return apiClient.get<TransactionsListResponse>(`/api/v1/users/${userId}/transactions`);
}

export function useTransactions(userId: number | undefined) {
 return useQuery({
  queryKey: queryKeys.transactions.list(userId ?? 0),
  queryFn: () => fetchTransactions(userId!),
  enabled: typeof userId === "number",
  staleTime: Number.POSITIVE_INFINITY,
 });
}
