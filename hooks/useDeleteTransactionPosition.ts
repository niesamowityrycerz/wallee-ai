import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { DestroyPositionResponse, Transaction, TransactionId } from "@/lib/api/types";

export type DeleteTransactionPositionVariables = {
  userId: number;
  transactionId: TransactionId;
  positionId: number;
};

async function deleteTransactionPosition({
  userId,
  transactionId,
  positionId,
}: DeleteTransactionPositionVariables): Promise<DestroyPositionResponse> {
  return apiClient.delete<DestroyPositionResponse>(
    `/api/v1/users/${userId}/transactions/${transactionId}/positions/${positionId}`
  );
}

export function useDeleteTransactionPosition() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTransactionPosition,
    onSuccess: (data, variables) => {
      const totals = data.transaction;
      queryClient.setQueryData<Transaction>(
        queryKeys.transactions.detail(variables.userId, variables.transactionId),
        (old) => {
          if (!old) return old;
          const products = old.products?.filter((p) => p.id !== variables.positionId) ?? [];
          return {
            ...old,
            amount: totals.total_price,
            total_discount: totals.total_discount,
            products,
          };
        }
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.listPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.summaryPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.dailySpendingPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.grossSpendingPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.spendingByTagPrefix(variables.userId) });
    },
  });
}
