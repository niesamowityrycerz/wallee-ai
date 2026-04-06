import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { Transaction, TransactionId } from "@/lib/api/types";

export function fetchTransaction(userId: number, transactionId: TransactionId): Promise<Transaction> {
  return apiClient.get<Transaction>(`/api/v1/users/${userId}/transactions/${transactionId}`);
}

export function useTransaction(userId: number | undefined, transactionId: TransactionId | undefined) {
  return useQuery<Transaction>({
    queryKey: queryKeys.transactions.detail(userId ?? 0, transactionId ?? 0),
    queryFn: () => fetchTransaction(userId!, transactionId!),
    enabled: typeof userId === "number" && transactionId !== undefined,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });
}
