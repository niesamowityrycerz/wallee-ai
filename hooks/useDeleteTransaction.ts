import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { TransactionId } from "@/lib/api/types";

export type DeleteTransactionVariables = {
  userId: number;
  transactionId: TransactionId;
};

async function deleteTransaction({ userId, transactionId }: DeleteTransactionVariables): Promise<void> {
  await apiClient.delete<void>(`/api/v1/users/${userId}/transactions/${transactionId}`);
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTransaction,
    onSuccess: (_data, variables) => {
      queryClient.removeQueries({
        queryKey: queryKeys.transactions.detail(variables.userId, variables.transactionId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.listPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.summaryPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.dailySpendingPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.grossSpendingPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.spendingByTagPrefix(variables.userId) });
    },
  });
}
